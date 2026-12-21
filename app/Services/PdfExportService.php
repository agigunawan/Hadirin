<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Event;
use App\Models\Signatory;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

final class PdfExportService
{
    public function __construct(
        private readonly AppConfigService $appConfigService,
        private readonly SwafotoThumbnailService $swafotoThumbnailService,
        private readonly SignatureImageService $signatureImageService,
    ) {}

    /**
     * Menghasilkan berkas PDF unduhan SPJ resmi BBKK Tanjung Priok.
     */
    public function downloadSpjPdf(Event $event): Response
    {
        try {
            $event->loadMissing('room');

            $attendees = $this->fetchAttendees($event);
            $columns = $this->buildColumns($event, $attendees);
            $columns = $this->assignColumnWidths($columns);
            $pimpinan = $this->resolvePimpinanProfile($event);

            $rows = $attendees->map(function ($attendee, int $index) use ($columns): array {
                $row = [];
                foreach ($columns as $col) {
                    $row[$col['id']] = ($col['value'])($attendee, $index);
                }
                return $row;
            });

            $fontDir = storage_path('fonts');
            if (! is_dir($fontDir)) {
                @mkdir($fontDir, 0777, true);
            }
            $writableFontDir = (is_dir($fontDir) && is_writable($fontDir)) ? $fontDir : sys_get_temp_dir();

            $pdf = Pdf::loadView('exports.spj-pdf', [
                'event' => $event,
                'columns' => $columns,
                'rows' => $rows,
                'pimpinan' => $pimpinan,
            ])
                ->setPaper('a4', 'landscape')
                ->setOption('font_dir', $writableFontDir)
                ->setOption('font_cache', $writableFontDir)
                ->setOption('temp_dir', sys_get_temp_dir())
                // Disable remote fetches so DomPDF never deadlocks on local storage URLs.
                ->setOption('enable_remote', false)
                ->setOption('isHtml5ParserEnabled', true);

            $sanitizedTitle = Str::slug($event->title) ?: 'agenda';
            $dateStr = $event->event_date?->format('Y-m-d') ?? now()->format('Y-m-d');
            $fileName = "SPJ_Hadirin_{$dateStr}_{$sanitizedTitle}.pdf";

            return $pdf->download($fileName);
        } catch (\Throwable $e) {
            Log::error('PDF_EXPORT_FAILED', [
                'event_id' => $event->id,
                'exception' => $e::class,
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);
            throw $e;
        }
    }

    private function fetchAttendees(Event $event): Collection
    {
        $query = $event->attendees()
            ->select([
                'id',
                'event_id',
                'full_name',
                'agency',
                'nip_or_id',
                'position',
                'gender',
                'phone',
                'address',
                'coordinates',
                'bank_name',
                'bank_account_no',
                'bank_account_name',
                'signature_data',
                'created_at',
            ])
            ->orderBy('created_at', 'asc');

        if (Schema::hasColumn('attendees', 'swafoto_data')) {
            $query->addSelect('swafoto_data');
        }

        return $query->get();
    }

    /**
     * @return array<int, array{id: string, heading: string, value: \Closure, include: bool}>
     */
    private function buildColumns(Event $event, Collection $attendees): array
    {
        $hasAttendees = $attendees->isNotEmpty();

        $hasAnyValue = function (string $key) use ($attendees): bool {
            return $attendees->contains(function ($attendee) use ($key): bool {
                $val = $attendee->{$key};
                if ($val === null) {
                    return false;
                }
                if ($val instanceof \BackedEnum) {
                    $val = $val->value;
                } elseif ($val instanceof \UnitEnum) {
                    $val = $val->name;
                }
                $str = trim((string) $val);
                return $str !== '' && $str !== '-';
            });
        };

        $hasAnySwafoto = $hasAnyValue('swafoto_data');

        $candidates = [
            [
                'id' => 'no',
                'heading' => 'NO',
                'weight' => 3.0,
                'value' => fn ($attendee, int $index): int => $index + 1,
                'include' => true,
            ],
            [
                'id' => 'full_name',
                'heading' => 'NAMA LENGKAP & GELAR',
                'weight' => 10.5,
                'value' => fn ($attendee): string => $attendee->full_name ?? '-',
                'include' => $hasAttendees ? $hasAnyValue('full_name') : $event->isFieldActive('full_name'),
            ],
            [
                'id' => 'agency',
                'heading' => 'INSTANSI / BAGIAN',
                'weight' => 8.0,
                'value' => fn ($attendee): string => $attendee->agency ?? '-',
                'include' => $hasAttendees ? $hasAnyValue('agency') : $event->isFieldActive('agency'),
            ],
            [
                'id' => 'nip_or_id',
                'heading' => 'NIP / NIK',
                'weight' => 9.0,
                'value' => fn ($attendee): string => $attendee->nip_or_id ?? '-',
                'include' => $hasAttendees ? $hasAnyValue('nip_or_id') : $event->isFieldActive('nip_or_id'),
            ],
            [
                'id' => 'position',
                'heading' => 'JABATAN',
                'weight' => 7.5,
                'value' => fn ($attendee): string => $attendee->position ?? '-',
                'include' => $hasAttendees ? $hasAnyValue('position') : $event->isFieldActive('position'),
            ],
            [
                'id' => 'gender',
                'heading' => 'L / P',
                'weight' => 5.0,
                'value' => fn ($attendee): string => $attendee->gender?->label() ?? '-',
                'include' => $hasAttendees ? $hasAnyValue('gender') : $event->isFieldActive('gender'),
            ],
            [
                'id' => 'phone',
                'heading' => 'NO. HP / WA',
                'weight' => 7.5,
                'value' => fn ($attendee): string => $attendee->phone ?? '-',
                'include' => $hasAttendees ? $hasAnyValue('phone') : $event->isFieldActive('phone'),
            ],
            [
                'id' => 'address',
                'heading' => 'ALAMAT',
                'weight' => 7.5,
                'value' => fn ($attendee): string => $attendee->address ?? '-',
                'include' => $hasAttendees ? $hasAnyValue('address') : $event->isFieldActive('address'),
            ],
            [
                'id' => 'coordinates',
                'heading' => 'KOORDINAT GPS',
                'weight' => 8.5,
                'value' => fn ($attendee): string => $attendee->coordinates ?? '-',
                'include' => $hasAttendees ? $hasAnyValue('coordinates') : $event->isFieldActive('coordinates'),
            ],
            [
                'id' => 'swafoto',
                'heading' => 'SWAFOTO',
                'weight' => 6.0,
                'value' => fn ($attendee): ?string => $this->swafotoThumbnailService->toPdfDataUri($attendee->swafoto_data),
                'include' => $hasAttendees ? $hasAnySwafoto : $event->isFieldActive('swafoto'),
            ],
            [
                'id' => 'bank_name',
                'heading' => 'BANK',
                'weight' => 5.0,
                'value' => fn ($attendee): string => $attendee->bank_name ?? '-',
                'include' => $hasAttendees ? $hasAnyValue('bank_name') : $event->isFieldActive('transport'),
            ],
            [
                'id' => 'bank_account_no',
                'heading' => 'NO. REKENING',
                'weight' => 7.0,
                'value' => fn ($attendee): string => $attendee->bank_account_no ?? '-',
                'include' => $hasAttendees ? $hasAnyValue('bank_account_no') : $event->isFieldActive('transport'),
            ],
            [
                'id' => 'bank_account_name',
                'heading' => 'ATAS NAMA',
                'weight' => 6.5,
                'value' => fn ($attendee): string => $attendee->bank_account_name ?? '-',
                'include' => $hasAttendees ? $hasAnyValue('bank_account_name') : $event->isFieldActive('transport'),
            ],
            [
                'id' => 'signature',
                'heading' => 'TANDA TANGAN',
                'weight' => 7.5,
                'value' => fn ($attendee): ?string => $this->signatureImageService->toPdfDataUri($attendee->signature_data),
                'include' => true,
            ],
            [
                'id' => 'waktu',
                'heading' => 'WAKTU (WIB)',
                'weight' => 6.5,
                'value' => fn ($attendee): string => $attendee->created_at ? $attendee->created_at->format('d/m/Y H:i:s') : '-',
                'include' => true,
            ],
        ];

        return array_values(array_filter($candidates, fn (array $col): bool => (bool) $col['include']));
    }

    /**
     * Normalize active column weights into exact percentages summing to 100%.
     *
     * @param array<int, array<string, mixed>> $columns
     * @return array<int, array<string, mixed>>
     */
    private function assignColumnWidths(array $columns): array
    {
        $totalWeight = array_sum(array_map(fn (array $col): float => (float) ($col['weight'] ?? 6.0), $columns));
        if ($totalWeight <= 0) {
            return $columns;
        }

        $used = 0.0;
        $lastIndex = count($columns) - 1;

        foreach ($columns as $idx => $col) {
            if ($idx === $lastIndex) {
                $columns[$idx]['width_pct'] = round(max(1.0, 100.0 - $used), 2);
            } else {
                $pct = round(((float) ($col['weight'] ?? 6.0) / $totalWeight) * 100.0, 2);
                $columns[$idx]['width_pct'] = $pct;
                $used += $pct;
            }
        }

        return $columns;
    }

    /**
     * @return array{name: ?string, nip: ?string, position: string, date_text: string, signature: ?string}
     */
    private function resolvePimpinanProfile(Event $event): array
    {
        $pimpinanName = $event->pimpinan_name;
        $pimpinanNip = $event->pimpinan_nip;
        $pimpinanPosition = $event->pimpinan_position;
        $pimpinanSignature = $event->pimpinan_signature;

        if (! $pimpinanName && $event->created_by) {
            try {
                if (Schema::hasTable('signatories')) {
                    $defaultSignatory = Signatory::where('user_id', $event->created_by)
                        ->orderByDesc('is_default')
                        ->orderBy('name')
                        ->first();
                    if ($defaultSignatory) {
                        $pimpinanName = $defaultSignatory->name;
                        $pimpinanNip = $defaultSignatory->nip;
                        $pimpinanPosition = $defaultSignatory->position;
                        $pimpinanSignature = $defaultSignatory->signature_data;
                    }
                }
            } catch (\Throwable) {
                // Fall through to global pimpinan config.
            }
        }

        if (! $pimpinanName) {
            try {
                $defaultPimpinan = $this->appConfigService->getPimpinanProfile();
                $pimpinanName = $defaultPimpinan['name'] ?? null;
                $pimpinanNip = $defaultPimpinan['nip'] ?? null;
                $pimpinanPosition = $defaultPimpinan['position'] ?? ('Ketua ' . $event->work_unit);
                $pimpinanSignature = $defaultPimpinan['signature_data'] ?? ($defaultPimpinan['signature_url'] ?? null);
            } catch (\Throwable) {
                // Keep empty pimpinan fallback if config lookup fails.
            }
        }

        $dateFallback = $event->event_date?->translatedFormat('d F Y') ?? now()->translatedFormat('d F Y');

        return [
            'name' => $pimpinanName,
            'nip' => $pimpinanNip,
            'position' => $pimpinanPosition ?: ('Ketua ' . $event->work_unit),
            'date_text' => $event->pimpinan_date_text ?: ('Jakarta, ' . $dateFallback),
            'signature' => $this->signatureImageService->toPdfDataUri($pimpinanSignature),
        ];
    }
}
