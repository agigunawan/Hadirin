import { and, count, eq } from 'drizzle-orm';
import { db } from '@/db';
import { workLocations } from '@/db/schema';
import {
  CONFIG_FIELD_META,
  DEFAULT_EVENT_GEOFENCE,
  type ConfigFieldKey,
  type EventGeofenceConfig,
  type EventGeofenceMode,
} from '@/lib/config-fields';
import { hasCollision } from '@/lib/collision';
import { parseCoordinates } from '@/lib/geofence';
import { getTomorrowDateString, timeToMinutes } from '@/lib/time';

export interface ParsedEventInput {
  title: string;
  roomId: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
  workUnit: string;
  configFields: Record<ConfigFieldKey, { enabled: boolean; required: boolean }>;
  geofence: EventGeofenceConfig;
}

export function parseEventFormData(formData: FormData): ParsedEventInput {
  const cleanStr = (key: string) =>
    String(formData.get(key) ?? '')
      .replace(/<[^>]*>/g, '')
      .trim();

  const title = cleanStr('title');
  const roomId = cleanStr('room_id');
  const eventDate = cleanStr('event_date');
  const startTime = cleanStr('start_time');
  const endTime = cleanStr('end_time');
  const workUnit = cleanStr('work_unit');

  const geoEnabledRaw = formData.get('geofence_enabled');
  const geoEnabled =
    geoEnabledRaw === '1' || geoEnabledRaw === 'true' || geoEnabledRaw === 'on';
  const modeRaw = cleanStr('geofence_mode');
  const mode: EventGeofenceMode =
    modeRaw === 'work_location' || modeRaw === 'custom'
      ? modeRaw
      : 'all_locations';
  const radiusRaw = Number(cleanStr('geofence_radius_meters'));
  const radiusMeters = Number.isFinite(radiusRaw) && radiusRaw > 0
    ? Math.round(radiusRaw)
    : DEFAULT_EVENT_GEOFENCE.radiusMeters;

  const geofence: EventGeofenceConfig = {
    enabled: geoEnabled,
    mode,
    workLocationId: cleanStr('geofence_work_location_id') || null,
    customName: cleanStr('geofence_custom_name'),
    latitude: cleanStr('geofence_latitude'),
    longitude: cleanStr('geofence_longitude'),
    radiusMeters,
  };

  const configFields = {} as Record<ConfigFieldKey, { enabled: boolean; required: boolean }>;
  for (const field of CONFIG_FIELD_META) {
    const raw = formData.get(`config_${field.key}`);
    const enabled =
      field.key === 'coordinates' && geoEnabled
        ? true
        : raw === '1' || raw === 'true' || raw === 'on';
    configFields[field.key] = { enabled, required: enabled };
  }

  return {
    title,
    roomId,
    eventDate,
    startTime,
    endTime,
    startMinutes: timeToMinutes(startTime),
    endMinutes: timeToMinutes(endTime),
    workUnit,
    configFields,
    geofence,
  };
}

export async function validateEventInput(
  input: ParsedEventInput,
  options: {
    enforceTomorrow: boolean;
    excludeEventId?: string;
    skipCollisionCheck?: boolean;
  }
): Promise<string[]> {
  const errors: string[] = [];

  if (!input.title) errors.push('Nama kegiatan / rapat wajib diisi.');
  if (!input.roomId) errors.push('Pilihan ruang rapat wajib ditentukan.');
  if (!input.eventDate) {
    errors.push('Tanggal pelaksanaan kegiatan wajib ditentukan.');
  } else if (options.enforceTomorrow && input.eventDate < getTomorrowDateString()) {
    errors.push('Sesuai regulasi (FR-01), pengajuan kegiatan wajib diproses minimal H-1 sebelum pelaksanaan.');
  }
  if (!/^\d{2}:\d{2}$/.test(input.startTime)) {
    errors.push('Jam mulai kegiatan wajib diisi (format HH:MM).');
  }
  if (!/^\d{2}:\d{2}$/.test(input.endTime)) {
    errors.push('Jam selesai kegiatan wajib diisi (format HH:MM).');
  }
  if (input.endMinutes <= input.startMinutes) {
    errors.push('Jam selesai kegiatan harus lebih akhir dari jam mulai kegiatan.');
  }
  if (!input.workUnit) {
    errors.push('Tim kerja / seksi penyelenggara wajib diisi.');
  }

  if (input.geofence.enabled) {
    if (input.geofence.radiusMeters < 10 || input.geofence.radiusMeters > 10000) {
      errors.push('Radius kunci lokasi harus berada di antara 10 sampai 10.000 meter.');
    }

    if (input.geofence.mode === 'custom') {
      if (!input.geofence.customName) {
        errors.push('Nama titik lokasi kustom wajib diisi saat mengaktifkan kunci lokasi kustom.');
      }
      const parsedCoords = parseCoordinates(
        `${input.geofence.latitude}, ${input.geofence.longitude}`
      );
      if (!parsedCoords) {
        errors.push('Titik koordinat Latitude dan Longitude lokasi kustom tidak valid.');
      }
    } else if (input.geofence.mode === 'work_location') {
      if (!input.geofence.workLocationId) {
        errors.push('Pilih salah satu lokasi kerja terdaftar untuk dikunci.');
      } else {
        const loc = await db.query.workLocations.findFirst({
          where: and(
            eq(workLocations.id, input.geofence.workLocationId),
            eq(workLocations.isActive, true)
          ),
        });
        if (!loc) {
          errors.push('Lokasi kerja yang dipilih tidak ditemukan atau sedang nonaktif.');
        }
      }
    } else {
      const [{ activeCount }] = await db
        .select({ activeCount: count() })
        .from(workLocations)
        .where(eq(workLocations.isActive, true));
      if (Number(activeCount) === 0) {
        errors.push(
          'Belum ada lokasi kerja terdaftar yang aktif. Pilih mode Titik Koordinat Kustom atau tambahkan Lokasi Kerja di menu Super Admin.'
        );
      }
    }
  }

  if (errors.length === 0 && !options.skipCollisionCheck) {
    const collision = await hasCollision({
      roomId: input.roomId,
      eventDate: input.eventDate,
      startMinutes: input.startMinutes,
      endMinutes: input.endMinutes,
      excludeEventId: options.excludeEventId,
    });
    if (collision) {
      errors.push(
        'Ruang rapat terpilih telah terisi pada tanggal dan rentang jam tersebut. Silakan pilih ruang atau jam lain.'
      );
    }
  }

  return errors;
}
