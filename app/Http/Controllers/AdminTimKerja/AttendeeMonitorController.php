<?php

declare(strict_types=1);

namespace App\Http\Controllers\AdminTimKerja;

use App\Enums\Gender;
use App\Http\Controllers\Controller;
use App\Models\Attendee;
use App\Models\Event;
use App\Services\AuditLogService;
use App\Services\ExcelExportService;
use App\Services\PdfExportService;
use App\Services\SwafotoThumbnailService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

final class AttendeeMonitorController extends Controller
{
    public function __construct(
        private readonly ExcelExportService $excelExportService,
        private readonly PdfExportService $pdfExportService,
        private readonly AuditLogService $auditLogService,
        private readonly SwafotoThumbnailService $swafotoThumbnailService,
    ) {}

    public function show(Event $event, Request $request): View
    {
        $this->authorizeEventAccess($request, $event);

        $attendees = $event->attendees()
            ->with('evaluation')
            ->orderBy('created_at', 'desc')
            ->paginate(25);

        return view('admin-tim-kerja.attendees.show', [
            'event' => $event,
            'attendees' => $attendees,
        ]);
    }

    public function store(Event $event, Request $request): RedirectResponse
    {
        $this->authorizeEventAccess($request, $event);
        $validated = $this->validateAttendee($request, $event);

        try {
            $attendee = $event->attendees()->create([
                ...$validated,
                'created_at' => now(),
            ]);
        } catch (UniqueConstraintViolationException) {
            return back()->withInput()->withErrors([
                'nip_or_id' => 'NIP / NIK tersebut sudah terdaftar pada kegiatan ini.',
            ]);
        }

        $this->auditLogService->log(
            action: 'ADD_PESERTA',
            detail: "{$request->user()->name} menambahkan peserta '{$attendee->full_name}' pada kegiatan '{$event->title}'"
        );

        return redirect()->route('admin-tim-kerja.events.monitor', $event)
            ->with('success', "Peserta '{$attendee->full_name}' berhasil ditambahkan.");
    }

    public function update(Event $event, Attendee $attendee, Request $request): RedirectResponse
    {
        $this->authorizeEventAccess($request, $event);
        $this->ensureAttendeeBelongsToEvent($event, $attendee);

        $validated = $this->validateAttendee($request, $event, $attendee);

        if (empty($validated['signature_data'])) {
            unset($validated['signature_data']);
        }

        try {
            $attendee->update($validated);
        } catch (UniqueConstraintViolationException) {
            return back()->withInput()->withErrors([
                'nip_or_id' => 'NIP / NIK tersebut sudah terdaftar pada kegiatan ini.',
            ]);
        }

        $this->auditLogService->log(
            action: 'UPDATE_PESERTA',
            detail: "{$request->user()->name} memperbarui data peserta '{$attendee->full_name}' pada kegiatan '{$event->title}'"
        );

        return redirect()->route('admin-tim-kerja.events.monitor', $event)
            ->with('success', "Data peserta '{$attendee->full_name}' berhasil diperbarui.");
    }

    public function destroy(Event $event, Attendee $attendee, Request $request): RedirectResponse
    {
        $this->authorizeEventAccess($request, $event);
        $this->ensureAttendeeBelongsToEvent($event, $attendee);

        $name = $attendee->full_name;
        $attendee->delete();

        $this->auditLogService->log(
            action: 'DELETE_PESERTA',
            detail: "{$request->user()->name} menghapus data peserta '{$name}' dari kegiatan '{$event->title}'"
        );

        return redirect()->route('admin-tim-kerja.events.monitor', $event)
            ->with('success', "Data peserta '{$name}' berhasil dihapus.");
    }

    public function export(Event $event, Request $request): BinaryFileResponse
    {
        $this->authorizeEventAccess($request, $event);

        $response = $this->excelExportService->downloadSpjExcel($event);

        $this->auditLogService->log(
            action: 'EXPORT_SPJ_EXCEL',
            detail: "Admin Tim Kerja {$request->user()->name} mengunduh berkas SPJ untuk '{$event->title}'"
        );

        return $response;
    }

    public function exportPdf(Event $event, Request $request): Response
    {
        $this->authorizeEventAccess($request, $event);

        $response = $this->pdfExportService->downloadSpjPdf($event);

        $this->auditLogService->log(
            action: 'EXPORT_SPJ_PDF',
            detail: "Admin Tim Kerja {$request->user()->name} mengunduh berkas SPJ format PDF untuk '{$event->title}'"
        );

        return $response;
    }

    private function authorizeEventAccess(Request $request, Event $event): void
    {
        $user = $request->user();
        if ($event->created_by !== $user->id && ! $user->isSuperAdmin()) {
            abort(403, 'Anda tidak berhak mengelola data peserta pada kegiatan ini.');
        }
    }

    private function ensureAttendeeBelongsToEvent(Event $event, Attendee $attendee): void
    {
        if ($attendee->event_id !== $event->id) {
            abort(404);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function validateAttendee(Request $request, Event $event, ?Attendee $attendee = null): array
    {
        $nullableTrim = fn (string $key): ?string => ($v = strip_tags(trim((string) $request->input($key)))) !== '' ? $v : null;
        $hasField = fn (string $configKey, string $inputKey): bool => $event->isFieldActive($configKey) || $request->has($inputKey);

        $merged = [
            'is_internal' => $request->has('is_internal') ? $request->boolean('is_internal') : ($attendee?->is_internal ?? true),
            'signature_data' => trim((string) $request->input('signature_data')) ?: null,
        ];
        $rules = [
            'is_internal' => ['boolean'],
            'signature_data' => $attendee === null
                ? ['required', 'string', 'max:1048576', 'regex:/^data:image\/(png|jpe?g|webp);base64,/']
                : ['nullable', 'string', 'max:1048576', 'regex:/^data:image\/(png|jpe?g|webp);base64,/'],
        ];

        if ($hasField('full_name', 'full_name')) {
            $rawName = strip_tags(trim((string) $request->input('full_name')));
            $merged['full_name'] = $rawName !== '' ? $rawName : ($event->isFieldActive('full_name') ? '' : 'Peserta Hadir');
            $rules['full_name'] = $event->isFieldRequired('full_name')
                ? ['required', 'string', 'max:150']
                : ['nullable', 'string', 'max:150'];
        } elseif ($attendee === null) {
            $merged['full_name'] = 'Peserta Hadir';
            $rules['full_name'] = ['nullable', 'string', 'max:150'];
        }

        if ($hasField('nip_or_id', 'nip_or_id')) {
            $nip = trim((string) preg_replace('/[^0-9a-zA-Z]/', '', (string) $request->input('nip_or_id')));
            $merged['nip_or_id'] = $nip !== '' ? $nip : null;
            $uniqueNipRule = Rule::unique('attendees', 'nip_or_id')
                ->where(fn ($query) => $query->where('event_id', $event->id));
            if ($attendee !== null) {
                $uniqueNipRule->ignore($attendee->id);
            }
            $rules['nip_or_id'] = [
                $event->isFieldRequired('nip_or_id') && $event->isFieldActive('nip_or_id') ? 'required' : 'nullable',
                'string',
                'max:20',
                $uniqueNipRule,
            ];
        }

        if ($hasField('agency', 'agency')) {
            $merged['agency'] = $nullableTrim('agency');
            $rules['agency'] = [$event->isFieldRequired('agency') ? 'required' : 'nullable', 'string', 'max:150'];
        }

        if ($hasField('position', 'position')) {
            $merged['position'] = $nullableTrim('position');
            $rules['position'] = [$event->isFieldRequired('position') ? 'required' : 'nullable', 'string', 'max:100'];
        }

        if ($hasField('gender', 'gender')) {
            $merged['gender'] = $request->input('gender') ?: null;
            $rules['gender'] = [$event->isFieldRequired('gender') ? 'required' : 'nullable', Rule::enum(Gender::class)];
        }

        if ($hasField('phone', 'phone')) {
            $phone = trim((string) preg_replace('/[^0-9+]/', '', (string) $request->input('phone')));
            $merged['phone'] = $phone !== '' ? $phone : null;
            $rules['phone'] = [$event->isFieldRequired('phone') ? 'required' : 'nullable', 'string', 'max:25'];
        }

        if ($hasField('address', 'address')) {
            $merged['address'] = $nullableTrim('address');
            $rules['address'] = [$event->isFieldRequired('address') ? 'required' : 'nullable', 'string', 'max:255'];
        }

        if ($hasField('coordinates', 'coordinates')) {
            $merged['coordinates'] = $nullableTrim('coordinates');
            $rules['coordinates'] = ['nullable', 'string', 'max:100'];
        }

        if ($event->isFieldActive('transport') || $request->hasAny(['bank_name', 'bank_account_no', 'bank_account_name'])) {
            $bankAccountNo = trim((string) preg_replace('/[^0-9]/', '', (string) $request->input('bank_account_no')));
            $merged['bank_name'] = $nullableTrim('bank_name');
            $merged['bank_account_no'] = $bankAccountNo !== '' ? $bankAccountNo : null;
            $merged['bank_account_name'] = $nullableTrim('bank_account_name');
            $rules['bank_name'] = ['nullable', 'string', 'max:50'];
            $rules['bank_account_no'] = ['nullable', 'string', 'max:30'];
            $rules['bank_account_name'] = ['nullable', 'string', 'max:100'];
        }

        if ($event->isFieldActive('swafoto')) {
            $rules['swafoto_file'] = ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'];
            $rules['swafoto_data'] = ['nullable', 'string', 'max:4194304', 'regex:/^data:image\/(png|jpe?g|webp);base64,/'];
        }

        $request->merge($merged);

        $validated = $request->validate($rules, [
            'full_name.required' => 'Nama lengkap peserta wajib diisi.',
            'nip_or_id.required' => 'NIP / NIK peserta wajib diisi.',
            'nip_or_id.unique' => 'NIP / NIK tersebut sudah terdaftar pada kegiatan ini.',
            'agency.required' => 'Instansi / bagian wajib diisi.',
            'position.required' => 'Jabatan kedinasan wajib diisi.',
            'gender.required' => 'Jenis kelamin wajib dipilih.',
            'phone.required' => 'Nomor HP / WhatsApp wajib diisi.',
            'address.required' => 'Alamat asal / kantor wajib diisi.',
            'swafoto_file.image' => 'Berkas swafoto harus berupa gambar.',
            'swafoto_file.mimes' => 'Format swafoto harus PNG, JPG, JPEG, atau WebP.',
            'swafoto_file.max' => 'Ukuran berkas swafoto maksimal 2 MB.',
            'swafoto_data.regex' => 'Format data swafoto tidak valid (harus PNG, JPG, atau WebP).',
            'swafoto_data.max' => 'Ukuran data swafoto melebihi batas maksimal.',
            'signature_data.required' => 'Tanda tangan digital peserta wajib digoreskan.',
            'signature_data.regex' => 'Format tanda tangan digital tidak valid (harus PNG, JPG, atau WebP).',
            'signature_data.max' => 'Ukuran tanda tangan digital melebihi batas maksimal.',
        ]);

        unset($validated['swafoto_file']);

        if (empty($validated['swafoto_data'])) {
            unset($validated['swafoto_data']);
        } else {
            $compressed = $this->swafotoThumbnailService->toDataUri($validated['swafoto_data'], 600, 75);
            if ($compressed !== null) {
                $validated['swafoto_data'] = $compressed;
            } else {
                unset($validated['swafoto_data']);
            }
        }

        if ($request->hasFile('swafoto_file')) {
            $file = $request->file('swafoto_file');
            $raw = file_get_contents($file->getRealPath());
            if ($raw !== false && $raw !== '') {
                $rawDataUri = 'data:' . ($file->getMimeType() ?: 'image/jpeg') . ';base64,' . base64_encode($raw);
                $compressed = $this->swafotoThumbnailService->toDataUri($rawDataUri, 600, 75);
                if ($compressed !== null) {
                    $validated['swafoto_data'] = $compressed;
                }
            }
        }

        return $validated;
    }
}
