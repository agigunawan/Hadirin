import type { APIContext } from 'astro';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { attendees, events, rooms } from '@/db/schema';
import { logAudit } from '@/lib/audit';
import { isFieldActive } from '@/lib/config-fields';
import { resolveEventPimpinan, type PimpinanProfile } from '@/lib/pimpinan';
import { getClientIp } from '@/lib/request';
import { minutesToTime } from '@/lib/time';

export interface ExportAttendeeRow {
  id: string;
  fullName: string | null;
  agency: string | null;
  isInternal: boolean;
  gender: string | null;
  nipOrId: string | null;
  position: string | null;
  phone: string | null;
  address: string | null;
  bankName: string | null;
  bankAccountNo: string | null;
  bankAccountName: string | null;
  coordinates: string | null;
  swafotoData: string | null;
  signatureData: string;
  createdAt: Date;
}

export interface ExportColumnDef {
  id:
    | 'no'
    | 'full_name'
    | 'agency'
    | 'position'
    | 'nip_or_id'
    | 'gender'
    | 'phone'
    | 'address'
    | 'coordinates'
    | 'swafoto'
    | 'bank_name'
    | 'bank_account_no'
    | 'bank_account_name'
    | 'signature'
    | 'waktu';
  heading: string;
  weight: number;
  isImage?: boolean;
  getText: (row: ExportAttendeeRow, index: number) => string;
  getImage?: (row: ExportAttendeeRow) => string | null;
}

export interface LoadedExportData {
  event: {
    id: string;
    title: string;
    roomName: string;
    eventDate: string;
    formattedDate: string;
    formattedTime: string;
    workUnit: string;
    createdBy: string;
    configFields: unknown;
  };
  attendees: ExportAttendeeRow[];
  columns: ExportColumnDef[];
  pimpinan: PimpinanProfile;
}

export function sanitizeFormula(value: unknown): string {
  const str = String(value ?? '-').trim();
  if (!str) return '-';
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function parseDataUriImage(dataUri: string | null | undefined): {
  extension: 'png' | 'jpeg';
  buffer: Buffer;
  pdfDataUri: string;
} | null {
  if (!dataUri) return null;
  const match = /^data:image\/(png|jpe?g);base64,(.+)$/i.exec(dataUri.trim());
  if (!match) return null;

  const extRaw = match[1].toLowerCase();
  const extension: 'png' | 'jpeg' = extRaw === 'png' ? 'png' : 'jpeg';
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) return null;

  return {
    extension,
    buffer,
    pdfDataUri: `data:image/${extension};base64,${match[2]}`,
  };
}

function formatWib(dt: Date | null | undefined): string {
  if (!dt) return '-';
  return new Date(dt).toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
}

export function resolveExportColumns(
  configFields: unknown,
  rows: ExportAttendeeRow[]
): ExportColumnDef[] {
  const hasAttendees = rows.length > 0;
  const hasAnyValue = (getter: (r: ExportAttendeeRow) => string | null | undefined) =>
    rows.some((r) => {
      const val = (getter(r) ?? '').trim();
      return val !== '' && val !== '-';
    });

  const candidates: Array<ExportColumnDef & { include: boolean }> = [
    {
      id: 'no',
      heading: 'NO',
      weight: 3,
      getText: (_r, idx) => String(idx + 1),
      include: true,
    },
    {
      id: 'full_name',
      heading: 'NAMA LENGKAP & GELAR',
      weight: 12,
      getText: (r) => r.fullName || '-',
      include: hasAttendees
        ? hasAnyValue((r) => r.fullName)
        : isFieldActive(configFields, 'full_name'),
    },
    {
      id: 'agency',
      heading: 'INSTANSI / BAGIAN',
      weight: 10,
      getText: (r) => r.agency || '-',
      include: hasAttendees
        ? hasAnyValue((r) => r.agency)
        : isFieldActive(configFields, 'agency'),
    },
    {
      id: 'position',
      heading: 'JABATAN',
      weight: 9,
      getText: (r) => r.position || '-',
      include: hasAttendees
        ? hasAnyValue((r) => r.position)
        : isFieldActive(configFields, 'position'),
    },
    {
      id: 'nip_or_id',
      heading: 'NIP / ID PEGAWAI',
      weight: 9,
      getText: (r) => r.nipOrId || '-',
      include: hasAttendees
        ? hasAnyValue((r) => r.nipOrId)
        : isFieldActive(configFields, 'nip_or_id'),
    },
    {
      id: 'gender',
      heading: 'JENIS KELAMIN',
      weight: 6,
      getText: (r) =>
        r.gender === 'LAKI_LAKI'
          ? 'Laki-laki'
          : r.gender === 'PEREMPUAN'
            ? 'Perempuan'
            : '-',
      include: hasAttendees
        ? hasAnyValue((r) => r.gender)
        : isFieldActive(configFields, 'gender'),
    },
    {
      id: 'phone',
      heading: 'NO. HP',
      weight: 7,
      getText: (r) => r.phone || '-',
      include: hasAttendees
        ? hasAnyValue((r) => r.phone)
        : isFieldActive(configFields, 'phone'),
    },
    {
      id: 'address',
      heading: 'ALAMAT',
      weight: 10,
      getText: (r) => r.address || '-',
      include: hasAttendees
        ? hasAnyValue((r) => r.address)
        : isFieldActive(configFields, 'address'),
    },
    {
      id: 'coordinates',
      heading: 'KOORDINAT GPS',
      weight: 7,
      getText: (r) => r.coordinates || '-',
      include: hasAttendees
        ? hasAnyValue((r) => r.coordinates)
        : isFieldActive(configFields, 'coordinates'),
    },
    {
      id: 'swafoto',
      heading: 'SWAFOTO',
      weight: 7,
      isImage: true,
      getText: () => '',
      getImage: (r) => r.swafotoData,
      include: hasAttendees
        ? hasAnyValue((r) => r.swafotoData)
        : isFieldActive(configFields, 'swafoto'),
    },
    {
      id: 'bank_name',
      heading: 'BANK',
      weight: 5,
      getText: (r) => r.bankName || '-',
      include: hasAttendees
        ? hasAnyValue((r) => r.bankName)
        : isFieldActive(configFields, 'transport'),
    },
    {
      id: 'bank_account_no',
      heading: 'NO. REKENING',
      weight: 7,
      getText: (r) => r.bankAccountNo || '-',
      include: hasAttendees
        ? hasAnyValue((r) => r.bankAccountNo)
        : isFieldActive(configFields, 'transport'),
    },
    {
      id: 'bank_account_name',
      heading: 'ATAS NAMA',
      weight: 6.5,
      getText: (r) => r.bankAccountName || '-',
      include: hasAttendees
        ? hasAnyValue((r) => r.bankAccountName)
        : isFieldActive(configFields, 'transport'),
    },
    {
      id: 'signature',
      heading: 'TANDA TANGAN',
      weight: 8,
      isImage: true,
      getText: () => '',
      getImage: (r) => r.signatureData,
      include: true,
    },
    {
      id: 'waktu',
      heading: 'WAKTU (WIB)',
      weight: 6.5,
      getText: (r) => formatWib(r.createdAt),
      include: true,
    },
  ];

  return candidates.filter((c) => c.include);
}

export async function loadEventForExport(
  eventId: string
): Promise<LoadedExportData | null> {
  const found = await db
    .select({ event: events, roomName: rooms.name })
    .from(events)
    .leftJoin(rooms, eq(events.roomId, rooms.id))
    .where(eq(events.id, eventId))
    .limit(1);

  const row = found[0];
  if (!row) return null;

  const attendeeRows = await db
    .select()
    .from(attendees)
    .where(eq(attendees.eventId, row.event.id))
    .orderBy(asc(attendees.createdAt));

  const pimpinan = await resolveEventPimpinan(row.event);
  const formattedDate = new Date(`${row.event.eventDate}T00:00:00`).toLocaleDateString(
    'id-ID',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  );
  const formattedTime = `${minutesToTime(row.event.startMinutes)} - ${minutesToTime(
    row.event.endMinutes
  )} WIB`;

  if (!pimpinan.dateText) {
    const shortDate = new Date(`${row.event.eventDate}T00:00:00`).toLocaleDateString(
      'id-ID',
      {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }
    );
    pimpinan.dateText = `Jakarta, ${shortDate}`;
  }

  return {
    event: {
      id: row.event.id,
      title: row.event.title,
      roomName: row.roomName ?? '-',
      eventDate: row.event.eventDate,
      formattedDate,
      formattedTime,
      workUnit: row.event.workUnit,
      createdBy: row.event.createdBy,
      configFields: row.event.configFields,
    },
    attendees: attendeeRows,
    columns: resolveExportColumns(row.event.configFields, attendeeRows),
    pimpinan,
  };
}

export async function handleSpjExportRequest(
  context: APIContext,
  format: 'excel' | 'pdf',
  generator: (data: LoadedExportData) => Promise<Buffer>
): Promise<Response> {
  const user = context.locals.user;
  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const eventId = context.params.event ?? '';
  const data = await loadEventForExport(eventId);
  if (!data) {
    return new Response('Not Found', { status: 404 });
  }

  if (data.event.createdBy !== user.id && user.role !== 'SUPER_ADMIN') {
    return new Response('Forbidden', { status: 403 });
  }

  const buffer = await generator(data);

  await logAudit({
    action: format === 'excel' ? 'EXPORT_SPJ_EXCEL' : 'EXPORT_SPJ_PDF',
    detail: `User ${user.name} mengunduh berkas SPJ ${format.toUpperCase()} untuk '${data.event.title}'`,
    username: user.username,
    ipAddress: getClientIp(context.request, context.clientAddress),
  });

  const slug =
    data.event.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'kegiatan';

  const ext = format === 'excel' ? 'xlsx' : 'pdf';
  const contentType =
    format === 'excel'
      ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : 'application/pdf';

  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="SPJ-Daftar-Hadir-${slug}.${ext}"`,
      'Cache-Control': 'no-store',
    },
  });
}
