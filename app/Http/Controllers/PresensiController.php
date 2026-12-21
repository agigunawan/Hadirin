<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\EventStatus;
use App\Http\Requests\StoreAttendeeRequest;
use App\Http\Requests\StoreEvaluationRequest;
use App\Models\Attendee;
use App\Models\Event;
use App\Models\WorkLocation;
use App\Services\AuditLogService;
use App\Services\GeofenceService;
use App\Services\SwafotoThumbnailService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\View\View;

final class PresensiController extends Controller
{
    private const string SESSION_VERIFIED_KEY = 'presensi_verified_attendees';

    public function __construct(
        private readonly AuditLogService $auditLogService,
        private readonly GeofenceService $geofenceService,
        private readonly SwafotoThumbnailService $swafotoThumbnailService,
    ) {}

    public function show(Request $request, string $token): View
    {
        /** @var Event $event */
        $event = $request->attributes->get('current_event')
            ?? Event::with('room')->where('qr_token', $token)->firstOrFail();

        $geoConfig = $this->geofenceService->getConfig();
        $isGeofenceEnforced = (bool) ($geoConfig['is_enabled'] ?? false) && (bool) ($geoConfig['enforce_restriction'] ?? false);
        $officeLocation = ($isGeofenceEnforced || ! Schema::hasTable('work_locations'))
            ? null
            : WorkLocation::active()->where('type', 'KANTOR_INDUK')->first();

        return view('presensi.form', [
            'event' => $event,
            'token' => $token,
            'isGeofenceEnforced' => $isGeofenceEnforced,
            'defaultOfficeCoords' => $officeLocation
                ? "{$officeLocation->latitude}, {$officeLocation->longitude}"
                : null,
        ]);
    }

    public function store(StoreAttendeeRequest $request, string $token): RedirectResponse
    {
        $event = Event::where('qr_token', $token)->firstOrFail();

        if ($event->status !== EventStatus::APPROVED) {
            return back()->withErrors([
                'status' => 'Sesi daftar hadir untuk kegiatan ini sedang ditutup atau telah selesai.',
            ]);
        }

        $validated = $request->validated();

        if (! empty($validated['swafoto_data'])) {
            $compressed = $this->swafotoThumbnailService->toDataUri($validated['swafoto_data'], 600, 75);
            if ($compressed === null) {
                return back()->withInput()->withErrors([
                    'swafoto_data' => 'Format atau berkas foto swafoto tidak valid.',
                ]);
            }
            $validated['swafoto_data'] = $compressed;
        }

        // Cek duplikasi presensi (Zero Duplicate Submissions)
        if (! empty($validated['nip_or_id'])) {
            $isAlreadySubmitted = $event->attendees()
                ->where('nip_or_id', $validated['nip_or_id'])
                ->exists();

            if ($isAlreadySubmitted) {
                return back()->withInput()->withErrors([
                    'nip_or_id' => 'Data kehadiran dengan NIP/NIK tersebut sudah tercatat pada kegiatan ini.',
                ]);
            }
        } elseif (! empty($validated['full_name']) && $validated['full_name'] !== 'Peserta Hadir') {
            $isAlreadySubmitted = $event->attendees()
                ->where('full_name', $validated['full_name'])
                ->exists();

            if ($isAlreadySubmitted) {
                return back()->withInput()->withErrors([
                    'full_name' => 'Data kehadiran atas nama peserta tersebut sudah tercatat pada kegiatan ini.',
                ]);
            }
        }

        // Verifikasi Geofencing & Radius Lokasi Kerja
        $geoConfig = $this->geofenceService->getConfig();
        if (($geoConfig['is_enabled'] ?? false) && ($geoConfig['enforce_restriction'] ?? false)) {
            $parsedCoords = $this->geofenceService->parseCoordinates($validated['coordinates'] ?? null);

            if ($parsedCoords === null) {
                if ($geoConfig['strict_mode'] ?? false) {
                    return back()->withInput()->withErrors([
                        'coordinates' => 'Presensi wajib menyertakan koordinat GPS perangkat Anda untuk validasi lokasi kerja.',
                    ]);
                }
            } else {
                $verification = $this->geofenceService->verifyLocation($parsedCoords['lat'], $parsedCoords['lng']);
                if (! ($verification['is_valid'] ?? $verification['is_in_range'] ?? true)) {
                    $nearestName = $verification['nearest_location']?->name ?? 'kantor/pos BBKK Tanjung Priok';
                    $allowedRadius = $verification['allowed_radius'] ?? 50;
                    $distance = $verification['nearest_distance'] ?? 0;

                    return back()->withInput()->withErrors([
                        'coordinates' => "Presensi ditolak karena posisi Anda berada di luar radius lokasi kerja BBKK Tanjung Priok. Jarak Anda saat ini {$distance} meter dari {$nearestName} (Batas radius toleransi: {$allowedRadius} meter).",
                    ]);
                }
            }
        }

        try {
            $attendee = DB::transaction(function () use ($event, $validated, $request) {
                $attendee = $event->attendees()->create($validated);

                $idString = $attendee->nip_or_id ? " ({$attendee->nip_or_id})" : '';
                $this->auditLogService->log(
                    action: 'SUBMIT_KEHADIRAN',
                    detail: "Peserta {$attendee->full_name}{$idString} mengisi daftar hadir kegiatan '{$event->title}'",
                    username: $attendee->nip_or_id ?? $attendee->full_name ?? 'Guest',
                    ipAddress: $request->ip()
                );

                return $attendee;
            });
        } catch (UniqueConstraintViolationException) {
            return back()->withInput()->withErrors([
                'nip_or_id' => 'Data kehadiran dengan NIP/NIK tersebut sudah tercatat pada kegiatan ini.',
            ]);
        }

        $verified = (array) $request->session()->get(self::SESSION_VERIFIED_KEY, []);
        $verified[] = $attendee->id;
        $request->session()->put(self::SESSION_VERIFIED_KEY, array_values(array_unique($verified)));

        // Alihkan peserta ke pengisian survei IKM
        return redirect()->route('presensi.survey', [
            'token' => $token,
            'attendee' => $attendee->id,
        ])->with('success', 'Presensi Anda berhasil dicatat! Mohon berikan penilaian kepuasan layanan berikut.');
    }

    public function survey(Request $request, string $token, string $attendee): View|RedirectResponse
    {
        $event = Event::where('qr_token', $token)->firstOrFail();
        $attendeeModel = Attendee::where('event_id', $event->id)->findOrFail($attendee);
        $this->ensureAttendeeOwnedBySession($request, $attendeeModel);

        // Jika peserta sudah mengisi evaluasi, langsung alihkan ke halaman sukses
        if ($attendeeModel->evaluation()->exists()) {
            return redirect()->route('presensi.success', [
                'token' => $token,
                'attendee' => $attendeeModel->id,
            ]);
        }

        return view('presensi.survey', [
            'event' => $event,
            'attendee' => $attendeeModel,
            'token' => $token,
        ]);
    }

    public function storeSurvey(StoreEvaluationRequest $request, string $token, string $attendee): RedirectResponse
    {
        $event = Event::where('qr_token', $token)->firstOrFail();
        $attendeeModel = Attendee::where('event_id', $event->id)->findOrFail($attendee);
        $this->ensureAttendeeOwnedBySession($request, $attendeeModel);

        if ($attendeeModel->evaluation()->exists()) {
            return redirect()->route('presensi.success', [
                'token' => $token,
                'attendee' => $attendeeModel->id,
            ]);
        }

        DB::transaction(function () use ($request, $attendeeModel, $event) {
            $attendeeModel->evaluation()->create($request->validated());

            $this->auditLogService->log(
                action: 'SUBMIT_IKM',
                detail: "Peserta {$attendeeModel->full_name} mengisi penilaian IKM untuk kegiatan '{$event->title}'",
                username: $attendeeModel->nip_or_id ?? $attendeeModel->full_name ?? 'Guest',
                ipAddress: $request->ip()
            );
        });

        return redirect()->route('presensi.success', [
            'token' => $token,
            'attendee' => $attendeeModel->id,
        ]);
    }

    public function success(Request $request, string $token, string $attendee): View
    {
        $event = Event::with('room')->where('qr_token', $token)->firstOrFail();
        $attendeeModel = Attendee::with('evaluation')->where('event_id', $event->id)->findOrFail($attendee);
        $this->ensureAttendeeOwnedBySession($request, $attendeeModel);

        return view('presensi.success', [
            'event' => $event,
            'attendee' => $attendeeModel,
        ]);
    }

    private function ensureAttendeeOwnedBySession(Request $request, Attendee $attendee): void
    {
        $verified = (array) $request->session()->get(self::SESSION_VERIFIED_KEY, []);
        if (! in_array($attendee->id, $verified, true)) {
            abort(403, 'Akses ditolak. Tautan ini hanya dapat dibuka dari perangkat yang mengisi presensi.');
        }
    }
}
