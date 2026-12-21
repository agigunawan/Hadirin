import crypto from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { attendees } from '@/db/schema';
import { logAudit } from '@/lib/audit';
import type { ResolvedConfigFields } from '@/lib/config-fields';
import { stripHtmlTags } from '@/lib/enums';

const DATA_URI_IMAGE_REGEX = /^data:image\/(png|jpe?g);base64,/;

export interface ServiceRedirectResult {
  type: 'success' | 'error';
  message: string;
}

export async function handleAttendeeMonitorAction(params: {
  eventId: string;
  eventTitle: string;
  configFields: ResolvedConfigFields;
  formData: FormData;
  actor: App.SessionUser;
  ipAddress: string;
}): Promise<ServiceRedirectResult | null> {
  const { eventId, eventTitle, configFields, formData, actor, ipAddress } = params;
  const action = String(formData.get('_action') ?? '');
  const getStr = (k: string) => String(formData.get(k) ?? '').trim();
  const getSanitized = (k: string) => stripHtmlTags(getStr(k));

  if (action === 'delete_attendee') {
    const attendeeId = getStr('attendee_id');
    const target = await db.query.attendees.findFirst({
      where: and(eq(attendees.id, attendeeId), eq(attendees.eventId, eventId)),
    });
    if (!target) {
      return { type: 'error', message: 'Peserta tidak ditemukan.' };
    }
    await db.delete(attendees).where(eq(attendees.id, target.id));
    await logAudit({
      action: 'DELETE_PESERTA',
      detail: `${actor.name} menghapus data peserta '${target.fullName || '-'}' dari kegiatan '${eventTitle}'`,
      username: actor.username,
      ipAddress,
    });
    return {
      type: 'success',
      message: `Data peserta '${target.fullName || '-'}' berhasil dihapus.`,
    };
  }

  if (action !== 'create_attendee' && action !== 'update_attendee') {
    return null;
  }

  const fullName = getSanitized('full_name') || null;
  const nipOrId = getStr('nip_or_id').replace(/[^0-9a-zA-Z]/g, '') || null;
  const isInternal = getStr('is_internal') !== '0';
  const gender = getStr('gender') || null;
  const agency = getSanitized('agency') || null;
  const position = getSanitized('position') || null;
  const phone = getStr('phone').replace(/[^0-9+]/g, '') || null;
  const address = getSanitized('address') || null;
  const coordinates = getStr('coordinates') || null;
  const bankName = getSanitized('bank_name') || null;
  const bankAccountNo = getStr('bank_account_no').replace(/[^0-9]/g, '') || null;
  const bankAccountName = getSanitized('bank_account_name') || null;
  const swafotoData = getStr('swafoto_data') || null;
  const signatureData = getStr('signature_data');

  if (configFields.full_name.enabled && configFields.full_name.required && !fullName) {
    return { type: 'error', message: 'Nama lengkap peserta wajib diisi.' };
  }
  if (configFields.nip_or_id.enabled && configFields.nip_or_id.required && (!nipOrId || nipOrId.length < 4)) {
    return { type: 'error', message: 'NIP / NIK peserta wajib diisi (minimal 4 karakter).' };
  }
  if (configFields.agency.enabled && configFields.agency.required && !agency) {
    return { type: 'error', message: 'Instansi / bagian wajib diisi.' };
  }
  if (configFields.position.enabled && configFields.position.required && !position) {
    return { type: 'error', message: 'Jabatan kedinasan wajib diisi.' };
  }
  if (configFields.phone.enabled && configFields.phone.required && !phone) {
    return { type: 'error', message: 'Nomor HP / WhatsApp wajib diisi.' };
  }
  if (configFields.address.enabled && configFields.address.required && !address) {
    return { type: 'error', message: 'Alamat asal / kantor wajib diisi.' };
  }

  try {
    if (action === 'create_attendee') {
      if (!DATA_URI_IMAGE_REGEX.test(signatureData)) {
        return { type: 'error', message: 'Tanda tangan digital peserta wajib digoreskan (PNG/JPG).' };
      }

      await db.insert(attendees).values({
        id: crypto.randomUUID(),
        eventId,
        fullName,
        nipOrId,
        isInternal,
        gender,
        agency,
        position,
        phone,
        address,
        coordinates,
        bankName,
        bankAccountNo,
        bankAccountName,
        swafotoData: swafotoData && DATA_URI_IMAGE_REGEX.test(swafotoData) ? swafotoData : null,
        signatureData,
      });

      await logAudit({
        action: 'ADD_PESERTA',
        detail: `${actor.name} menambahkan peserta '${fullName || '-'}' pada kegiatan '${eventTitle}'`,
        username: actor.username,
        ipAddress,
      });
      return {
        type: 'success',
        message: `Peserta '${fullName || '-'}' berhasil ditambahkan.`,
      };
    }

    const attendeeId = getStr('attendee_id');
    const target = await db.query.attendees.findFirst({
      where: and(eq(attendees.id, attendeeId), eq(attendees.eventId, eventId)),
    });
    if (!target) {
      return { type: 'error', message: 'Peserta tidak ditemukan.' };
    }

    await db
      .update(attendees)
      .set({
        fullName,
        nipOrId,
        isInternal,
        gender,
        agency,
        position,
        phone,
        address,
        coordinates,
        bankName,
        bankAccountNo,
        bankAccountName,
        swafotoData:
          swafotoData && DATA_URI_IMAGE_REGEX.test(swafotoData)
            ? swafotoData
            : target.swafotoData,
        signatureData:
          signatureData && DATA_URI_IMAGE_REGEX.test(signatureData)
            ? signatureData
            : target.signatureData,
      })
      .where(eq(attendees.id, target.id));

    await logAudit({
      action: 'UPDATE_PESERTA',
      detail: `${actor.name} memperbarui data peserta '${fullName || '-'}' pada kegiatan '${eventTitle}'`,
      username: actor.username,
      ipAddress,
    });
    return {
      type: 'success',
      message: `Data peserta '${fullName || '-'}' berhasil diperbarui.`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('uq_attendee_event_nip') || msg.includes('Duplicate entry')) {
      return { type: 'error', message: 'NIP / NIK tersebut sudah terdaftar pada kegiatan ini.' };
    }
    return { type: 'error', message: 'Gagal menyimpan data peserta.' };
  }
}
