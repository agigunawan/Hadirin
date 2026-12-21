import { CONFIG_FIELD_META, type ConfigFieldKey } from '@/lib/config-fields';
import { hasCollision } from '@/lib/collision';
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
}

export function parseEventFormData(formData: FormData): ParsedEventInput {
  const title = String(formData.get('title') ?? '').replace(/<[^>]*>/g, '').trim();
  const roomId = String(formData.get('room_id') ?? '').trim();
  const eventDate = String(formData.get('event_date') ?? '').trim();
  const startTime = String(formData.get('start_time') ?? '').trim();
  const endTime = String(formData.get('end_time') ?? '').trim();
  const workUnit = String(formData.get('work_unit') ?? '').replace(/<[^>]*>/g, '').trim();

  const configFields = {} as Record<ConfigFieldKey, { enabled: boolean; required: boolean }>;
  for (const field of CONFIG_FIELD_META) {
    const raw = formData.get(`config_${field.key}`);
    const enabled = raw === '1' || raw === 'true' || raw === 'on';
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
