<?php

declare(strict_types=1);

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\WorkLocation;
use App\Services\AuditLogService;
use App\Services\GeofenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\View\View;

final class AppConfigController extends Controller
{
    public function __construct(
        private readonly GeofenceService $geofenceService,
        private readonly AuditLogService $auditLogService,
    ) {}

    public function index(Request $request): View
    {
        $locations = Schema::hasTable('work_locations')
            ? WorkLocation::orderBy('is_active', 'desc')
                ->orderByRaw("CASE WHEN type = 'KANTOR_INDUK' THEN 1 WHEN type = 'WILKER' THEN 2 ELSE 3 END")
                ->orderBy('name', 'asc')
                ->get()
            : collect();

        $geofenceConfig = $this->geofenceService->getConfig();

        $totalLocations = $locations->count();
        $activeLocations = $locations->where('is_active', true)->count();
        $kantorInduk = $locations->firstWhere('type', 'KANTOR_INDUK');

        return view('super-admin.config.index', [
            'locations' => $locations,
            'geofenceConfig' => $geofenceConfig,
            'totalLocations' => $totalLocations,
            'activeLocations' => $activeLocations,
            'kantorInduk' => $kantorInduk,
        ]);
    }

    public function updateGeofenceSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'is_enabled' => ['nullable', 'boolean'],
            'default_radius_meters' => ['required', 'integer', 'min:10', 'max:5000'],
            'enforce_restriction' => ['nullable', 'boolean'],
            'strict_mode' => ['nullable', 'boolean'],
            'office_center_name' => ['nullable', 'string', 'max:150'],
        ], [
            'default_radius_meters.required' => 'Radius toleransi presensi wajib ditentukan.',
            'default_radius_meters.integer' => 'Radius harus berupa bilangan bulat meter.',
            'default_radius_meters.min' => 'Radius toleransi minimal adalah 10 meter.',
            'default_radius_meters.max' => 'Radius toleransi maksimal adalah 5.000 meter.',
        ]);

        $this->geofenceService->updateConfig([
            'is_enabled' => $request->boolean('is_enabled'),
            'default_radius_meters' => (int) $validated['default_radius_meters'],
            'enforce_restriction' => $request->boolean('enforce_restriction'),
            'strict_mode' => $request->boolean('strict_mode'),
            'office_center_name' => $validated['office_center_name'] ?? 'Gedung Kantor Utama BBKK Tanjung Priok',
        ]);

        $radius = (int) $validated['default_radius_meters'];
        $status = $request->boolean('is_enabled') ? 'Aktif' : 'Nonaktif';

        $this->auditLogService->log(
            action: 'UPDATE_GEOFENCE_SETTINGS',
            detail: "Super Admin {$request->user()->name} memperbarui pengaturan Geofencing (Status: {$status}, Radius Toleransi: {$radius} meter)."
        );

        return redirect()->route('super-admin.config.index', ['tab' => 'geofence'])
            ->with('success', "Pengaturan Geofencing berhasil diperbarui (Radius Toleransi: {$radius} Meter).");
    }

    public function storeLocation(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'type' => ['required', 'string', 'in:KANTOR_INDUK,WILKER,POS_PELAYANAN'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'radius_meters' => ['required', 'integer', 'min:10', 'max:5000'],
            'address' => ['nullable', 'string', 'max:255'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Nama lokasi kerja / Wilker wajib diisi.',
            'type.required' => 'Pilih kategori tipe lokasi.',
            'latitude.required' => 'Titik koordinat Latitude wajib diisi.',
            'longitude.required' => 'Titik koordinat Longitude wajib diisi.',
            'radius_meters.required' => 'Radius toleransi presensi wajib diisi.',
            'radius_meters.min' => 'Radius minimal adalah 10 meter.',
            'radius_meters.max' => 'Radius maksimal adalah 5.000 meter.',
        ]);

        $location = WorkLocation::create([
            'name' => trim($validated['name']),
            'type' => $validated['type'],
            'latitude' => (float) $validated['latitude'],
            'longitude' => (float) $validated['longitude'],
            'radius_meters' => (int) $validated['radius_meters'],
            'address' => !empty($validated['address']) ? trim($validated['address']) : null,
            'is_active' => $request->boolean('is_active', true),
        ]);

        $this->auditLogService->log(
            action: 'CREATE_WORK_LOCATION',
            detail: "Super Admin {$request->user()->name} menambahkan titik koordinat lokasi kerja baru: '{$location->name}' (Radius: {$location->radius_meters}m)."
        );

        return redirect()->route('super-admin.config.index', ['tab' => 'geofence'])
            ->with('success', "Titik lokasi kerja '{$location->name}' berhasil ditambahkan ke sistem.");
    }

    public function updateLocation(Request $request, WorkLocation $location): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'type' => ['required', 'string', 'in:KANTOR_INDUK,WILKER,POS_PELAYANAN'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'radius_meters' => ['required', 'integer', 'min:10', 'max:5000'],
            'address' => ['nullable', 'string', 'max:255'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Nama lokasi kerja / Wilker wajib diisi.',
            'type.required' => 'Pilih kategori tipe lokasi.',
            'latitude.required' => 'Titik koordinat Latitude wajib diisi.',
            'longitude.required' => 'Titik koordinat Longitude wajib diisi.',
            'radius_meters.required' => 'Radius toleransi presensi wajib diisi.',
        ]);

        $oldName = $location->name;
        $location->update([
            'name' => trim($validated['name']),
            'type' => $validated['type'],
            'latitude' => (float) $validated['latitude'],
            'longitude' => (float) $validated['longitude'],
            'radius_meters' => (int) $validated['radius_meters'],
            'address' => !empty($validated['address']) ? trim($validated['address']) : null,
            'is_active' => $request->boolean('is_active'),
        ]);

        $this->auditLogService->log(
            action: 'UPDATE_WORK_LOCATION',
            detail: "Super Admin {$request->user()->name} memperbarui titik lokasi kerja: '{$oldName}'."
        );

        return redirect()->route('super-admin.config.index', ['tab' => 'geofence'])
            ->with('success', "Data titik lokasi kerja '{$location->name}' berhasil diperbarui.");
    }

    public function destroyLocation(WorkLocation $location, Request $request): RedirectResponse
    {
        $name = $location->name;
        $location->delete();

        $this->auditLogService->log(
            action: 'DELETE_WORK_LOCATION',
            detail: "Super Admin {$request->user()->name} menghapus titik lokasi kerja '{$name}'."
        );

        return redirect()->route('super-admin.config.index', ['tab' => 'geofence'])
            ->with('success', "Titik lokasi kerja '{$name}' berhasil dihapus dari sistem.");
    }

    public function toggleLocation(WorkLocation $location, Request $request): RedirectResponse
    {
        $location->update([
            'is_active' => !$location->is_active,
        ]);

        $statusText = $location->is_active ? 'diaktifkan' : 'dinonaktifkan';

        $this->auditLogService->log(
            action: 'UPDATE_WORK_LOCATION_STATUS',
            detail: "Super Admin {$request->user()->name} mengubah status lokasi '{$location->name}' menjadi {$statusText}."
        );

        return redirect()->route('super-admin.config.index', ['tab' => 'geofence'])
            ->with('success', "Status lokasi '{$location->name}' berhasil {$statusText}.");
    }

    public function testCoordinate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
        ]);

        $result = $this->geofenceService->verifyLocation(
            (float) $validated['latitude'],
            (float) $validated['longitude']
        );

        return response()->json([
            'success' => true,
            'is_in_range' => $result['is_in_range'],
            'is_valid' => $result['is_valid'],
            'nearest_name' => $result['nearest_location']?->name ?? 'Tidak ada',
            'nearest_distance' => $result['nearest_distance'] ?? 0,
            'allowed_radius' => $result['allowed_radius'] ?? 0,
            'matched_name' => $result['matched_location']?->name ?? null,
            'message' => $result['is_in_range']
                ? ($result['matched_location']
                    ? "Koordinat berada di dalam radius presensi {$result['matched_location']->name} (Jarak: {$result['nearest_distance']}m <= {$result['allowed_radius']}m)."
                    : ($result['message'] ?? 'Koordinat berada dalam rentang valid.'))
                : "Koordinat berada di luar radius lokasi terdekat {$result['nearest_location']?->name} (Jarak: {$result['nearest_distance']}m, Maksimum: {$result['allowed_radius']}m).",
        ]);
    }
}
