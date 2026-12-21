<?php

declare(strict_types=1);

namespace App\Exports;

use App\Models\Event;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithCustomStartCell;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

final class SpjAttendanceExport implements FromCollection, WithHeadings, WithStyles, ShouldAutoSize, WithTitle, WithCustomStartCell
{
    /**
     * @var array<int, array{id: string, heading: string, value: \Closure, include: bool}>|null
     */
    private ?array $activeColumns = null;

    private ?Collection $cachedAttendees = null;

    private bool $hasSwafotoColumn = false;

    public function __construct(
        private readonly Event $event
    ) {
        $this->hasSwafotoColumn = Schema::hasColumn('attendees', 'swafoto_data');
    }

    public function startCell(): string
    {
        return 'A6';
    }

    public function title(): string
    {
        return 'Daftar Hadir';
    }

    private function getAttendees(): Collection
    {
        if ($this->cachedAttendees === null) {
            $this->cachedAttendees = $this->event->attendees()
                ->orderBy('created_at', 'asc')
                ->get();
        }

        return $this->cachedAttendees;
    }

    private function sanitizeFormula(mixed $value): string
    {
        $str = (string) ($value ?? '-');
        if ($str === '') {
            return '-';
        }

        // Neutralize leading spreadsheet formula characters.
        if (in_array($str[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'" . $str;
        }

        return $str;
    }

    private function createTempImageFile(string $binary, string $extension): ?string
    {
        $tempPath = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'hadirin_' . uniqid('', true) . '.' . $extension;
        if (file_put_contents($tempPath, $binary) === false) {
            return null;
        }

        register_shutdown_function(static function () use ($tempPath): void {
            if (is_file($tempPath)) {
                @unlink($tempPath);
            }
        });

        return $tempPath;
    }

    /**
     * Menentukan kolom-kolom yang aktif dan memiliki data untuk dimunculkan pada Excel.
     * Kolom yang tidak dikonfigurasi / tidak diisi sama sekali tidak akan dimunculkan.
     *
     * @return array<int, array{id: string, heading: string, value: \Closure, include: bool}>
     */
    private function getActiveColumns(): array
    {
        if ($this->activeColumns !== null) {
            return $this->activeColumns;
        }

        $attendees = $this->getAttendees();
        $hasAttendees = $attendees->isNotEmpty();

        $hasAnyValue = function (string $key) use ($attendees): bool {
            return $attendees->contains(function ($attendee) use ($key) {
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

        $candidates = [
            [
                'id' => 'no',
                'heading' => 'NO',
                'value' => fn ($attendee, $index) => $index + 1,
                'include' => true,
            ],
            [
                'id' => 'full_name',
                'heading' => 'NAMA LENGKAP & GELAR',
                'value' => fn ($attendee) => $this->sanitizeFormula($attendee->full_name ?? '-'),
                'include' => $hasAttendees ? $hasAnyValue('full_name') : $this->event->isFieldActive('full_name'),
            ],
            [
                'id' => 'agency',
                'heading' => 'INSTANSI / BAGIAN',
                'value' => fn ($attendee) => $this->sanitizeFormula($attendee->agency ?? '-'),
                'include' => $hasAttendees ? $hasAnyValue('agency') : $this->event->isFieldActive('agency'),
            ],
            [
                'id' => 'nip_or_id',
                'heading' => 'NIP / NIK',
                'value' => fn ($attendee) => $attendee->nip_or_id ? "'" . $attendee->nip_or_id : '-',
                'include' => $hasAttendees ? $hasAnyValue('nip_or_id') : $this->event->isFieldActive('nip_or_id'),
            ],
            [
                'id' => 'position',
                'heading' => 'JABATAN KEDINASAN',
                'value' => fn ($attendee) => $this->sanitizeFormula($attendee->position ?? '-'),
                'include' => $hasAttendees ? $hasAnyValue('position') : $this->event->isFieldActive('position'),
            ],
            [
                'id' => 'gender',
                'heading' => 'JENIS KELAMIN',
                'value' => fn ($attendee) => $attendee->gender?->label() ?? '-',
                'include' => $hasAttendees ? $hasAnyValue('gender') : $this->event->isFieldActive('gender'),
            ],
            [
                'id' => 'phone',
                'heading' => 'NO HP / WHATSAPP',
                'value' => fn ($attendee) => $attendee->phone ? "'" . $attendee->phone : '-',
                'include' => $hasAttendees ? $hasAnyValue('phone') : $this->event->isFieldActive('phone'),
            ],
            [
                'id' => 'address',
                'heading' => 'ALAMAT ASAL',
                'value' => fn ($attendee) => $this->sanitizeFormula($attendee->address ?? '-'),
                'include' => $hasAttendees ? $hasAnyValue('address') : $this->event->isFieldActive('address'),
            ],
            [
                'id' => 'coordinates',
                'heading' => 'KOORDINAT LOKASI GPS',
                'value' => fn ($attendee) => $this->sanitizeFormula($attendee->coordinates ?? '-'),
                'include' => $hasAttendees ? $hasAnyValue('coordinates') : $this->event->isFieldActive('coordinates'),
            ],
            [
                'id' => 'swafoto',
                'heading' => 'SWAFOTO',
                'value' => fn ($attendee) => '',
                'include' => $this->hasSwafotoColumn
                    ? ($hasAttendees ? $hasAnyValue('swafoto_data') : $this->event->isFieldActive('swafoto'))
                    : false,
            ],
            [
                'id' => 'bank_name',
                'heading' => 'BANK',
                'value' => fn ($attendee) => $this->sanitizeFormula($attendee->bank_name ?? '-'),
                'include' => $hasAttendees ? $hasAnyValue('bank_name') : $this->event->isFieldActive('transport'),
            ],
            [
                'id' => 'bank_account_no',
                'heading' => 'NO. REKENING',
                'value' => fn ($attendee) => $attendee->bank_account_no ? "'" . $attendee->bank_account_no : '-',
                'include' => $hasAttendees ? $hasAnyValue('bank_account_no') : $this->event->isFieldActive('transport'),
            ],
            [
                'id' => 'bank_account_name',
                'heading' => 'ATAS NAMA REKENING',
                'value' => fn ($attendee) => $this->sanitizeFormula($attendee->bank_account_name ?? '-'),
                'include' => $hasAttendees ? $hasAnyValue('bank_account_name') : $this->event->isFieldActive('transport'),
            ],
            [
                'id' => 'signature',
                'heading' => 'TANDA TANGAN',
                'value' => fn ($attendee) => '',
                'include' => true,
            ],
            [
                'id' => 'waktu',
                'heading' => 'WAKTU PRESENSI (WIB)',
                'value' => fn ($attendee) => $attendee->created_at ? $attendee->created_at->format('d/m/Y H:i:s') : '-',
                'include' => true,
            ],
        ];

        $this->activeColumns = array_values(array_filter($candidates, fn ($col) => (bool) $col['include']));

        return $this->activeColumns;
    }

    public function headings(): array
    {
        return array_map(fn ($col) => $col['heading'], $this->getActiveColumns());
    }

    public function collection()
    {
        $columns = $this->getActiveColumns();

        return $this->getAttendees()
            ->map(function ($attendee, $index) use ($columns) {
                $row = [];
                foreach ($columns as $col) {
                    $row[$col['id']] = ($col['value'])($attendee, $index);
                }
                return $row;
            });
    }

    public function styles(Worksheet $sheet): array
    {
        $columns = $this->getActiveColumns();
        $colCount = max(count($columns), 1);
        $lastColumn = Coordinate::stringFromColumnIndex($colCount);
        $dateFallback = $this->event->event_date?->translatedFormat('d F Y') ?? now()->translatedFormat('d F Y');

        // Header Judul Kedinasan
        $sheet->setCellValue('A1', 'BALAI BESAR KEKARANTINAAN KESEHATAN TANJUNG PRIOK');
        $sheet->setCellValue('A2', 'REKAPITULASI DAFTAR HADIR PERTEMUAN');
        $sheet->setCellValue('A3', $this->sanitizeFormula('Kegiatan: ' . $this->event->title));
        $sheet->setCellValue('A4', 'Tanggal: ' . $dateFallback . ' | Waktu: ' . $this->event->formatted_time . ' | Ruang: ' . ($this->event->room?->name ?? '-'));

        if ($colCount > 1) {
            $sheet->mergeCells("A1:{$lastColumn}1");
            $sheet->mergeCells("A2:{$lastColumn}2");
            $sheet->mergeCells("A3:{$lastColumn}3");
            $sheet->mergeCells("A4:{$lastColumn}4");
        }

        $sheet->getStyle("A1:{$lastColumn}2")->getFont()->setBold(true)->setSize(13);
        $sheet->getStyle("A3:{$lastColumn}4")->getFont()->setSize(10);
        $sheet->getStyle("A1:{$lastColumn}2")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);

        // Styling tabel header A6:{$lastColumn}6
        $sheet->getStyle("A6:{$lastColumn}6")->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['rgb' => 'FFFFFF'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => '047857'], // Emerald 700
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ]);

        $highestRow = max($sheet->getHighestRow(), 6);

        // Border seluruh tabel data & perataan vertikal
        $sheet->getStyle("A6:{$lastColumn}{$highestRow}")->applyFromArray([
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                    'color' => ['rgb' => 'CBD5E1'],
                ],
            ],
            'alignment' => [
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ]);

        // Sisipkan Gambar Tanda Tangan & Swafoto Terkompresi Setiap Peserta
        $sigColIndex = null;
        $swafotoColIndex = null;
        foreach ($columns as $idx => $col) {
            if ($col['id'] === 'signature') {
                $sigColIndex = $idx + 1;
            } elseif ($col['id'] === 'swafoto') {
                $swafotoColIndex = $idx + 1;
            }
        }

        if ($sigColIndex !== null || $swafotoColIndex !== null) {
            $attendees = $this->getAttendees();

            foreach ($attendees as $idx => $attendee) {
                $rowNumber = 7 + $idx;
                $sheet->getRowDimension($rowNumber)->setRowHeight(42);
            }

            if ($sigColIndex !== null) {
                $sigColLetter = Coordinate::stringFromColumnIndex($sigColIndex);
                $sheet->getColumnDimension($sigColLetter)->setWidth(20);
                $signatureService = app(\App\Services\SignatureImageService::class);

                foreach ($attendees as $idx => $attendee) {
                    $rowNumber = 7 + $idx;
                    $imageBinary = $signatureService->toTrimmedPngBinary($attendee->signature_data);
                    if ($imageBinary === null) {
                        continue;
                    }

                    $tempPath = $this->createTempImageFile($imageBinary, 'png');
                    if ($tempPath === null) {
                        continue;
                    }

                    try {
                        $drawing = new \PhpOffice\PhpSpreadsheet\Worksheet\Drawing();
                        $drawing->setName('TTD ' . ($attendee->full_name ?? 'Peserta'));
                        $drawing->setDescription('Tanda Tangan ' . ($attendee->full_name ?? 'Peserta'));
                        $drawing->setPath($tempPath);
                        $drawing->setHeight(32);
                        $drawing->setCoordinates($sigColLetter . $rowNumber);
                        $drawing->setOffsetX(24);
                        $drawing->setOffsetY(6);
                        $drawing->setWorksheet($sheet);
                    } catch (\Throwable) {
                        // Fail silently if attendee signature cannot be parsed
                    }
                }

                if ($highestRow >= 7) {
                    $sheet->getStyle("{$sigColLetter}7:{$sigColLetter}{$highestRow}")
                        ->getAlignment()
                        ->setHorizontal(Alignment::HORIZONTAL_CENTER)
                        ->setVertical(Alignment::VERTICAL_CENTER);
                }
            }

            if ($swafotoColIndex !== null) {
                $swafotoColLetter = Coordinate::stringFromColumnIndex($swafotoColIndex);
                $sheet->getColumnDimension($swafotoColLetter)->setWidth(14);
                $thumbnailService = app(\App\Services\SwafotoThumbnailService::class);

                foreach ($attendees as $idx => $attendee) {
                    $rowNumber = 7 + $idx;
                    $jpegBinary = $thumbnailService->toJpegBinary($attendee->swafoto_data);
                    if ($jpegBinary === null) {
                        continue;
                    }

                    $tempPath = $this->createTempImageFile($jpegBinary, 'jpg');
                    if ($tempPath === null) {
                        continue;
                    }

                    try {
                        $drawing = new \PhpOffice\PhpSpreadsheet\Worksheet\Drawing();
                        $drawing->setName('Swafoto ' . ($attendee->full_name ?? 'Peserta'));
                        $drawing->setDescription('Swafoto ' . ($attendee->full_name ?? 'Peserta'));
                        $drawing->setPath($tempPath);
                        $drawing->setHeight(36);
                        $drawing->setCoordinates($swafotoColLetter . $rowNumber);
                        $drawing->setOffsetX(18);
                        $drawing->setOffsetY(4);
                        $drawing->setWorksheet($sheet);
                    } catch (\Throwable) {
                        // Fail silently if swafoto thumbnail cannot be embedded
                    }
                }

                if ($highestRow >= 7) {
                    $sheet->getStyle("{$swafotoColLetter}7:{$swafotoColLetter}{$highestRow}")
                        ->getAlignment()
                        ->setHorizontal(Alignment::HORIZONTAL_CENTER)
                        ->setVertical(Alignment::VERTICAL_CENTER);
                }
            }
        }

        // Bukti Pengesahan Pimpinan Kedinasan
        $pimpinanName = $this->event->pimpinan_name;
        $pimpinanNip = $this->event->pimpinan_nip;
        $pimpinanPosition = $this->event->pimpinan_position;
        $pimpinanSignature = $this->event->pimpinan_signature;

        // Fallback ke penandatangan default milik pembuat agenda, lalu profil pimpinan global
        if (! $pimpinanName && $this->event->created_by) {
            try {
                if (Schema::hasTable('signatories')) {
                    $defaultSignatory = \App\Models\Signatory::where('user_id', $this->event->created_by)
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
                // Abaikan jika tabel belum tersedia
            }
        }

        if (! $pimpinanName && class_exists(\App\Services\AppConfigService::class)) {
            try {
                $defaultPimpinan = app(\App\Services\AppConfigService::class)->getPimpinanProfile();
                $pimpinanName = $defaultPimpinan['name'] ?? null;
                $pimpinanNip = $defaultPimpinan['nip'] ?? null;
                $pimpinanPosition = $defaultPimpinan['position'] ?? ('Ketua ' . $this->event->work_unit);
                $pimpinanSignature = $defaultPimpinan['signature_data'] ?? ($defaultPimpinan['signature_url'] ?? null);
            } catch (\Throwable) {
                // Abaikan jika service tidak tersedia
            }
        }

        if ($pimpinanName || $pimpinanPosition || $pimpinanSignature) {
            $signStartColIndex = max(1, $colCount >= 4 ? $colCount - 2 : ($colCount >= 2 ? $colCount - 1 : 1));
            $signEndColIndex = $colCount;
            $signCol = Coordinate::stringFromColumnIndex($signStartColIndex);
            $signEndCol = Coordinate::stringFromColumnIndex($signEndColIndex);

            $signRow = $highestRow + 2;

            // Baris Tempat & Tanggal
            $dateText = $this->event->pimpinan_date_text ?: ('Jakarta, ' . $dateFallback);
            $sheet->setCellValue("{$signCol}{$signRow}", $this->sanitizeFormula($dateText));

            // Baris Jabatan Penandatangan
            $posText = $pimpinanPosition ?: ('Ketua ' . $this->event->work_unit);
            $sheet->setCellValue("{$signCol}" . ($signRow + 1), $this->sanitizeFormula($posText));

            if ($colCount > 1 && $signStartColIndex !== $signEndColIndex) {
                $sheet->mergeCells("{$signCol}{$signRow}:{$signEndCol}{$signRow}");
                $sheet->mergeCells("{$signCol}" . ($signRow + 1) . ":{$signEndCol}" . ($signRow + 1));
            }

            // Beri tinggi ruang tanda tangan yang proporsional (3 baris x 18pt)
            $sheet->getRowDimension($signRow + 2)->setRowHeight(18);
            $sheet->getRowDimension($signRow + 3)->setRowHeight(18);
            $sheet->getRowDimension($signRow + 4)->setRowHeight(18);

            // Sisipkan Gambar Tanda Tangan jika tersedia (auto-trim & center)
            if ($pimpinanSignature) {
                try {
                    $signatureService = app(\App\Services\SignatureImageService::class);
                    $imageBinary = $signatureService->toTrimmedPngBinary($pimpinanSignature);

                    if ($imageBinary !== null) {
                        $tempPath = $this->createTempImageFile($imageBinary, 'png');
                        if ($tempPath !== null) {
                            $sigHeight = 52;
                            $imgInfo = @getimagesizefromstring($imageBinary);
                            $renderedWidth = ($imgInfo && $imgInfo[1] > 0)
                                ? (int) round($sigHeight * ($imgInfo[0] / $imgInfo[1]))
                                : 120;

                            $mergedWidthPx = 0;
                            for ($c = $signStartColIndex; $c <= $signEndColIndex; $c++) {
                                $colW = $sheet->getColumnDimension(Coordinate::stringFromColumnIndex($c))->getWidth();
                                $mergedWidthPx += (int) round(($colW > 0 ? $colW : 18) * 7 + 5);
                            }
                            $offsetX = max(4, (int) round(($mergedWidthPx - $renderedWidth) / 2));

                            $drawing = new \PhpOffice\PhpSpreadsheet\Worksheet\Drawing();
                            $drawing->setName('Bukti Pengesahan Pimpinan');
                            $drawing->setDescription('Tanda Tangan Pimpinan');
                            $drawing->setPath($tempPath);
                            $drawing->setHeight($sigHeight);
                            $drawing->setCoordinates($signCol . ($signRow + 2));
                            $drawing->setOffsetX($offsetX);
                            $drawing->setOffsetY(8);
                            $drawing->setWorksheet($sheet);
                        }
                    }
                } catch (\Throwable) {
                    // Fail gracefully jika format gambar tidak valid
                }
            }

            // Nama & NIP Pimpinan
            $nameRow = $signRow + 5;
            $nipRow = $signRow + 6;

            $sheet->setCellValue("{$signCol}{$nameRow}", $this->sanitizeFormula($pimpinanName ?: '-'));
            $sheet->setCellValue("{$signCol}{$nipRow}", $pimpinanNip ? 'NIP. ' . $pimpinanNip : '');

            if ($colCount > 1 && $signStartColIndex !== $signEndColIndex) {
                $sheet->mergeCells("{$signCol}{$nameRow}:{$signEndCol}{$nameRow}");
                $sheet->mergeCells("{$signCol}{$nipRow}:{$signEndCol}{$nipRow}");
            }

            // Styling Blok TTD Pimpinan
            $sheet->getStyle("{$signCol}{$signRow}:{$signEndCol}{$nipRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $sheet->getStyle("{$signCol}{$signRow}:{$signEndCol}" . ($signRow + 1))->getFont()->setSize(10);
            $sheet->getStyle("{$signCol}{$nameRow}")->getFont()->setBold(true)->setUnderline(true)->setSize(11);
            $sheet->getStyle("{$signCol}{$nipRow}")->getFont()->setSize(10);
        }

        return [];
    }
}
