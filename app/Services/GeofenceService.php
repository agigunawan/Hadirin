<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AppConfig;
use App\Models\WorkLocation;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;

final class GeofenceService
{
    public const string CONFIG_KEY = 'GEOFENCE_SETTINGS';

    /**
     * Hitung jarak Haversine antara dua titik koordinat (dalam satuan Meter).
     */
    public function calculateDistance(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $earthRadius = 6371000; // Radius bumi dalam meter

        $latFrom = deg2rad($lat1);
        $lonFrom = deg2rad($lon1);
        $latTo = deg2rad($lat2);
        $lonTo = deg2rad($lon2);

        $latDelta = $latTo - $latFrom;
        $lonDelta = $lonTo - $lonFrom;

        $angle = 2 * asin(sqrt(min(1.0, max(0.0,
            pow(sin($latDelta / 2), 2) +
            cos($latFrom) * cos($latTo) * pow(sin($lonDelta / 2), 2)
        ))));

        return round($angle * $earthRadius, 1);
    }

    /**
     * Mengambil konfigurasi global Geofencing & Radius dari database.
     */
    public function getConfig(): array
    {
        return AppConfig::getValue(self::CONFIG_KEY, [
            'is_enabled' => true,
            'default_radius_meters' => 50,
            'enforce_restriction' => false,
            'strict_mode' => false,
            'office_center_name' => 'Gedung Kantor Utama BBKK Tanjung Priok',
        ]);
    }

    /**
     * Memperbarui konfigurasi global Geofencing.
     */
    public function updateConfig(array $data): void
    {
        $current = $this->getConfig();
        $updated = array_merge($current, [
            'is_enabled' => (bool) ($data['is_enabled'] ?? $current['is_enabled'] ?? true),
            'default_radius_meters' => max(10, (int) ($data['default_radius_meters'] ?? 50)),
            'enforce_restriction' => (bool) ($data['enforce_restriction'] ?? false),
            'strict_mode' => (bool) ($data['strict_mode'] ?? false),
            'office_center_name' => (string) ($data['office_center_name'] ?? 'Gedung Kantor Utama BBKK Tanjung Priok'),
        ]);

        AppConfig::setValue(self::CONFIG_KEY, $updated);
    }

    /**
     * Parsing string koordinat "lat, lng" menjadi array float [lat, lng].
     *
     * @return array{0: float, 1: float}|null
     */
    public function parseCoordinates(?string $coordString): ?array
    {
        if (empty($coordString)) {
            return null;
        }

        $parts = explode(',', $coordString);
        if (count($parts) !== 2) {
            return null;
        }

        $latStr = trim($parts[0]);
        $lngStr = trim($parts[1]);

        if (! preg_match('/^-?\d+(\.\d+)?$/', $latStr) || ! preg_match('/^-?\d+(\.\d+)?$/', $lngStr)) {
            return null;
        }

        $lat = (float) $latStr;
        $lng = (float) $lngStr;

        if ($lat < -90.0 || $lat > 90.0 || $lng < -180.0 || $lng > 180.0 || ($lat == 0.0 && $lng == 0.0)) {
            return null;
        }

        return [
            'lat' => $lat,
            'lng' => $lng,
            0 => $lat,
            1 => $lng,
        ];
    }

    /**
     * Memverifikasi apakah koordinat pegawai berada dalam radius salah satu titik lokasi kerja dinas.
     */
    public function verifyLocation(float $userLat, float $userLng): array
    {
        if (! Schema::hasTable('work_locations')) {
            return [
                'is_in_range' => true,
                'is_valid' => true,
                'nearest_location' => null,
                'nearest_distance' => 0.0,
                'allowed_radius' => 0,
                'matched_location' => null,
                'message' => 'Tabel lokasi kerja belum tersedia di database.',
            ];
        }

        $locations = WorkLocation::active()->get();

        if ($locations->isEmpty()) {
            return [
                'is_in_range' => true,
                'is_valid' => true,
                'nearest_location' => null,
                'nearest_distance' => 0.0,
                'allowed_radius' => 0,
                'matched_location' => null,
                'message' => 'Belum ada titik lokasi kerja aktif yang terdaftar.',
            ];
        }

        $evaluated = $locations->map(function (WorkLocation $loc) use ($userLat, $userLng) {
            $dist = $this->calculateDistance($userLat, $userLng, (float) $loc->latitude, (float) $loc->longitude);
            return [
                'location' => $loc,
                'distance' => $dist,
                'allowed_radius' => $loc->radius_meters,
                'is_valid' => $dist <= $loc->radius_meters,
            ];
        })->sortBy('distance')->values();

        $nearest = $evaluated->first();
        $matched = $evaluated->firstWhere('is_valid', true);

        $isInRange = $matched !== null;

        return [
            'is_in_range' => $isInRange,
            'is_valid' => $isInRange,
            'matched_location' => $matched['location'] ?? null,
            'nearest_location' => $nearest['location'] ?? null,
            'nearest_distance' => $nearest['distance'] ?? 0.0,
            'allowed_radius' => $nearest['allowed_radius'] ?? 50,
            'all_evaluations' => $evaluated->all(),
        ];
    }
}
