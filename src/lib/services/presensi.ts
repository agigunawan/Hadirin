import crypto from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { attendees, auditLogs, evaluations } from '@/db/schema';
import type { ResolvedConfigFields } from '@/lib/config-fields';
import { IKM_RATINGS, stripHtmlTags, type IkmRating } from '@/lib/enums';
import { getGeofenceConfig, parseCoordinates, verifyLocation } from '@/lib/geofence';

const DATA_URI_IMAGE_REGEX = /^data:image\/(png|jpe?g);base64,/;

export interface PresensiSubmissionResult {
  ok: boolean;
  attendeeId?: string;
  errors: string[];
  oldValues: Record<string, string>;
}

export async function submitPresensiAttendance(params: {
  eventId: string;
  eventTitle: string;
  configFields: ResolvedConfigFields;
  formData: FormData;
  ipAddress: string;
}): Promise<PresensiSubmissionResult> {
  const { eventId, eventTitle, configFields, formData, ipAddress } = params;
  const getStr = (key: string) => String(formData.get(key) ?? '').trim();
  const getSanitized = (key: string) => stripHtmlTags(getStr(key));

  const oldValues: Record<string, string> = {
    is_internal: getStr('is_internal') || '1',
    full_name: getSanitized('full_name'),
    nip_or_id: getStr('nip_or_id'),
    gender: getStr('gender'),
    agency: getSanitized('agency'),
    position: getSanitized('position'),
    phone: getStr('phone'),
    address: getSanitized('address'),
    coordinates: getStr('coordinates'),
    has_transport: getStr('has_transport'),
    bank_name: getSanitized('bank_name'),
    bank_account_no: getStr('bank_account_no'),
    bank_account_name: getSanitized('bank_account_name'),
    swafoto_data: getStr('swafoto_data'),
    signature_data: getStr('signature_data'),
  };

  const cleanNip = oldValues.nip_or_id.replace(/[^0-9a-zA-Z]/g, '');
  const cleanPhone = oldValues.phone.replace(/[^0-9+]/g, '');
  const cleanBankAcc = oldValues.bank_account_no.replace(/[^0-9]/g, '');
  const hasTransport = configFields.transport.enabled && oldValues.has_transport === '1';

  const geoConfig = await getGeofenceConfig();
  const isGeofenceEnforced = Boolean(geoConfig.is_enabled && geoConfig.enforce_restriction);
  const coordinatesRequired =
    (configFields.coordinates.enabled && configFields.coordinates.required) ||
    (isGeofenceEnforced && geoConfig.strict_mode);

  const errors: string[] = [];

  if (configFields.full_name.enabled && configFields.full_name.required && !oldValues.full_name) {
    errors.push('Nama lengkap dan gelar kedinasan wajib diisi.');
  }
  if (configFields.nip_or_id.enabled && configFields.nip_or_id.required) {
    if (!cleanNip || cleanNip.length < 4 || cleanNip.length > 20) {
      errors.push('NIP, NIK, atau nomor identitas wajib diisi (4–20 karakter).');
    }
  }
  if (
    configFields.gender.enabled &&
    configFields.gender.required &&
    !['LAKI_LAKI', 'PEREMPUAN'].includes(oldValues.gender)
  ) {
    errors.push('Jenis kelamin wajib dipilih.');
  }
  if (configFields.agency.enabled && configFields.agency.required && !oldValues.agency) {
    errors.push('Instansi / bagian asal wajib diisi.');
  }
  if (configFields.position.enabled && configFields.position.required && !oldValues.position) {
    errors.push('Jabatan kedinasan wajib diisi.');
  }
  if (configFields.phone.enabled && configFields.phone.required && !cleanPhone) {
    errors.push('Nomor HP / WhatsApp wajib diisi.');
  }
  if (configFields.address.enabled && configFields.address.required && !oldValues.address) {
    errors.push('Alamat instansi/domisili wajib diisi.');
  }
  if (coordinatesRequired && !oldValues.coordinates) {
    errors.push('Koordinat lokasi GPS wajib dideteksi.');
  }
  if (hasTransport && (!oldValues.bank_name || !cleanBankAcc || !oldValues.bank_account_name)) {
    errors.push('Rincian bank, nomor rekening, dan pemilik rekening wajib diisi untuk transport.');
  }
  if (configFields.swafoto.enabled && configFields.swafoto.required) {
    if (!DATA_URI_IMAGE_REGEX.test(oldValues.swafoto_data)) {
      errors.push('Foto swafoto (selfie) bukti kehadiran wajib diambil (PNG/JPG).');
    }
  }
  if (!DATA_URI_IMAGE_REGEX.test(oldValues.signature_data)) {
    errors.push('Tanda tangan digital wajib dibubuhkan pada kanvas (PNG/JPG).');
  }

  if (errors.length === 0 && cleanNip) {
    const dupNip = await db.query.attendees.findFirst({
      where: and(eq(attendees.eventId, eventId), eq(attendees.nipOrId, cleanNip)),
    });
    if (dupNip) {
      errors.push('Data kehadiran dengan NIP/NIK tersebut sudah tercatat pada kegiatan ini.');
    }
  } else if (errors.length === 0 && oldValues.full_name && oldValues.full_name !== 'Peserta Hadir') {
    const dupName = await db.query.attendees.findFirst({
      where: and(eq(attendees.eventId, eventId), eq(attendees.fullName, oldValues.full_name)),
    });
    if (dupName) {
      errors.push('Data kehadiran atas nama peserta tersebut sudah tercatat pada kegiatan ini.');
    }
  }

  if (errors.length === 0 && isGeofenceEnforced) {
    const parsed = parseCoordinates(oldValues.coordinates);
    if (!parsed) {
      if (geoConfig.strict_mode || oldValues.coordinates) {
        errors.push('Koordinat GPS perangkat tidak valid untuk verifikasi lokasi kerja.');
      }
    } else {
      const verification = await verifyLocation(parsed.lat, parsed.lng);
      if (!verification.isValid) {
        const nearestName = verification.nearestLocation?.name ?? 'kantor/pos BBKK Tanjung Priok';
        errors.push(
          `Presensi ditolak karena posisi Anda berada di luar radius lokasi kerja. Jarak Anda ${verification.nearestDistance} meter dari ${nearestName} (maksimal ${verification.allowedRadius} meter).`
        );
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors, oldValues };
  }

  const attendeeId = crypto.randomUUID();
  try {
    await db.transaction(async (tx) => {
      await tx.insert(attendees).values({
        id: attendeeId,
        eventId,
        fullName: oldValues.full_name || null,
        agency: oldValues.agency || null,
        isInternal: oldValues.is_internal !== '0',
        gender: oldValues.gender || null,
        nipOrId: cleanNip || null,
        position: oldValues.position || null,
        phone: cleanPhone || null,
        address: oldValues.address || null,
        bankName: hasTransport ? oldValues.bank_name : null,
        bankAccountNo: hasTransport ? cleanBankAcc : null,
        bankAccountName: hasTransport ? oldValues.bank_account_name : null,
        coordinates: oldValues.coordinates || null,
        swafotoData: oldValues.swafoto_data || null,
        signatureData: oldValues.signature_data,
      });

      const idLabel = cleanNip ? ` (${cleanNip})` : '';
      await tx.insert(auditLogs).values({
        action: 'SUBMIT_KEHADIRAN',
        detail: `Peserta ${oldValues.full_name || 'Peserta'}${idLabel} mengisi daftar hadir kegiatan '${eventTitle}'`,
        username: cleanNip || oldValues.full_name || 'Guest',
        ipAddress,
      });
    });

    return { ok: true, attendeeId, errors: [], oldValues };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('uq_attendee_event_nip') || msg.includes('Duplicate entry')) {
      return {
        ok: false,
        errors: ['Data kehadiran dengan NIP/NIK tersebut sudah tercatat pada kegiatan ini.'],
        oldValues,
      };
    }
    return {
      ok: false,
      errors: ['Terjadi kesalahan saat menyimpan presensi. Silakan coba lagi.'],
      oldValues,
    };
  }
}

const surveySchema = z.object({
  rating: z.enum(IKM_RATINGS, {
    message: 'Pilih salah satu tingkat kepuasan layanan.',
  }),
  feedback: z.string().max(1000).optional(),
});

export async function submitPresensiSurvey(params: {
  attendeeId: string;
  attendeeName: string | null;
  attendeeNip: string | null;
  eventTitle: string;
  formData: FormData;
  ipAddress: string;
}): Promise<{ ok: boolean; error?: string }> {
  const parsed = surveySchema.safeParse({
    rating: String(params.formData.get('rating') ?? '').trim(),
    feedback: stripHtmlTags(String(params.formData.get('feedback') ?? '')),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Pilih salah satu tingkat kepuasan layanan.',
    };
  }

  const rating: IkmRating = parsed.data.rating;
  const feedback = parsed.data.feedback || null;

  await db.transaction(async (tx) => {
    await tx.insert(evaluations).values({
      id: crypto.randomUUID(),
      attendeeId: params.attendeeId,
      rating,
      feedback,
    });

    await tx.insert(auditLogs).values({
      action: 'SUBMIT_IKM',
      detail: `Peserta ${params.attendeeName || 'Peserta'} mengisi penilaian IKM untuk kegiatan '${params.eventTitle}'`,
      username: params.attendeeNip || params.attendeeName || 'Guest',
      ipAddress: params.ipAddress,
    });
  });

  return { ok: true };
}
