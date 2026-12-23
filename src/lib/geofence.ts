import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { appConfigs, workLocations } from '@/db/schema';
import type { EventGeofenceConfig } from '@/lib/config-fields';

export interface GeofenceSettings {
  is_enabled: boolean;
  default_radius_meters: number;
  enforce_restriction: boolean;
  strict_mode: boolean;
  office_center_name: string;
}

export const DEFAULT_GEOFENCE_SETTINGS: GeofenceSettings = {
  is_enabled: true,
  default_radius_meters: 50,
  enforce_restriction: false,
  strict_mode: false,
  office_center_name: 'Gedung Kantor Utama BBKK Tanjung Priok',
};

export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadiusMeters = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const latFrom = toRad(lat1);
  const lonFrom = toRad(lon1);
  const latTo = toRad(lat2);
  const lonTo = toRad(lon2);
  const latDelta = latTo - latFrom;
  const lonDelta = lonTo - lonFrom;

  const angle =
    2 *
    Math.asin(
      Math.sqrt(
        Math.min(
          1,
          Math.max(
            0,
            Math.sin(latDelta / 2) ** 2 +
              Math.cos(latFrom) * Math.cos(latTo) * Math.sin(lonDelta / 2) ** 2
          )
        )
      )
    );

  return Math.round(angle * earthRadiusMeters * 10) / 10;
}

export function parseCoordinates(
  raw: string | null | undefined
): { lat: number; lng: number } | null {
  if (!raw) return null;
  const parts = raw.split(',');
  if (parts.length !== 2) return null;

  const latStr = parts[0].trim();
  const lngStr = parts[1].trim();
  if (!/^-?\d+(\.\d+)?$/.test(latStr) || !/^-?\d+(\.\d+)?$/.test(lngStr)) {
    return null;
  }

  const lat = Number(latStr);
  const lng = Number(lngStr);
  if (
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180 ||
    (lat === 0 && lng === 0)
  ) {
    return null;
  }
  return { lat, lng };
}

export async function getGeofenceConfig(): Promise<GeofenceSettings> {
  const row = await db.query.appConfigs.findFirst({
    where: eq(appConfigs.configKey, 'GEOFENCE_SETTINGS'),
  });
  if (!row) return DEFAULT_GEOFENCE_SETTINGS;
  return {
    ...DEFAULT_GEOFENCE_SETTINGS,
    ...(row.configValue as Partial<GeofenceSettings>),
  };
}

export async function updateGeofenceConfig(
  settings: Partial<GeofenceSettings>
): Promise<GeofenceSettings> {
  const current = await getGeofenceConfig();
  const merged: GeofenceSettings = {
    is_enabled: settings.is_enabled ?? current.is_enabled,
    default_radius_meters: Math.max(
      10,
      Number(settings.default_radius_meters ?? current.default_radius_meters)
    ),
    enforce_restriction:
      settings.enforce_restriction ?? current.enforce_restriction,
    strict_mode: settings.strict_mode ?? current.strict_mode,
    office_center_name:
      settings.office_center_name ?? current.office_center_name,
  };

  const existing = await db.query.appConfigs.findFirst({
    where: eq(appConfigs.configKey, 'GEOFENCE_SETTINGS'),
  });

  if (existing) {
    await db
      .update(appConfigs)
      .set({ configValue: merged })
      .where(eq(appConfigs.configKey, 'GEOFENCE_SETTINGS'));
  } else {
    await db.insert(appConfigs).values({
      configKey: 'GEOFENCE_SETTINGS',
      configValue: merged,
    });
  }
  return merged;
}

export async function verifyLocation(lat: number, lng: number) {
  const activeLocations = await db
    .select()
    .from(workLocations)
    .where(eq(workLocations.isActive, true));

  if (activeLocations.length === 0) {
    return {
      isValid: true,
      matchedLocation: null,
      nearestLocation: null,
      nearestDistance: 0,
      allowedRadius: 0,
      allEvaluations: [],
      message: 'Belum ada titik lokasi kerja aktif yang terdaftar.',
    };
  }

  const evaluations = activeLocations
    .map((loc) => {
      const distance = calculateDistanceMeters(
        lat,
        lng,
        Number(loc.latitude),
        Number(loc.longitude)
      );
      return {
        location: loc,
        distance,
        allowedRadius: loc.radiusMeters,
        isValid: distance <= loc.radiusMeters,
      };
    })
    .sort((a, b) => a.distance - b.distance);

  const nearest = evaluations[0] ?? null;
  const matched = evaluations.find((e) => e.isValid) ?? null;

  return {
    isValid: matched !== null,
    matchedLocation: matched?.location ?? null,
    nearestLocation: nearest?.location ?? null,
    nearestDistance: nearest?.distance ?? 0,
    allowedRadius: nearest?.allowedRadius ?? 50,
    allEvaluations: evaluations,
    message: null,
  };
}

export async function verifyEventGeofence(
  lat: number,
  lng: number,
  geofence: EventGeofenceConfig
): Promise<{
  isValid: boolean;
  targetName: string;
  distanceMeters: number;
  allowedRadius: number;
}> {
  if (geofence.mode === 'custom') {
    const targetLat = Number(geofence.latitude);
    const targetLng = Number(geofence.longitude);
    const allowedRadius = Math.max(10, geofence.radiusMeters || 100);
    const targetName = geofence.customName || 'lokasi kegiatan yang ditentukan';

    if (!Number.isFinite(targetLat) || !Number.isFinite(targetLng)) {
      return {
        isValid: false,
        targetName,
        distanceMeters: 0,
        allowedRadius,
      };
    }

    const distanceMeters = calculateDistanceMeters(lat, lng, targetLat, targetLng);
    return {
      isValid: distanceMeters <= allowedRadius,
      targetName,
      distanceMeters,
      allowedRadius,
    };
  }

  if (geofence.mode === 'work_location' && geofence.workLocationId) {
    const loc = await db.query.workLocations.findFirst({
      where: and(
        eq(workLocations.id, geofence.workLocationId),
        eq(workLocations.isActive, true)
      ),
    });

    if (loc) {
      const allowedRadius = Math.max(10, geofence.radiusMeters || loc.radiusMeters);
      const distanceMeters = calculateDistanceMeters(
        lat,
        lng,
        Number(loc.latitude),
        Number(loc.longitude)
      );
      return {
        isValid: distanceMeters <= allowedRadius,
        targetName: loc.name,
        distanceMeters,
        allowedRadius,
      };
    }
  }

  const globalCheck = await verifyLocation(lat, lng);
  return {
    isValid: globalCheck.isValid,
    targetName:
      globalCheck.nearestLocation?.name ?? 'kantor/pos BBKK Tanjung Priok',
    distanceMeters: globalCheck.nearestDistance,
    allowedRadius: globalCheck.allowedRadius,
  };
}
