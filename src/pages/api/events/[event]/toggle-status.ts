import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { events } from '@/db/schema';
import { logAudit } from '@/lib/audit';
import { EVENT_STATUS_LABELS, type EventStatus } from '@/lib/enums';
import { getClientIp } from '@/lib/request';

export const POST: APIRoute = async ({ params, locals, request, clientAddress }) => {
  const user = locals.user;
  if (!user || user.role !== 'SUPER_ADMIN') {
    return new Response(JSON.stringify({ success: false, message: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const eventId = params.event ?? '';
  const event = await db.query.events.findFirst({ where: eq(events.id, eventId) });
  if (!event) {
    return new Response(JSON.stringify({ success: false, message: 'Kegiatan tidak ditemukan.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (event.status !== 'APPROVED' && event.status !== 'CLOSED') {
    return new Response(
      JSON.stringify({ success: false, message: 'Status kegiatan ini tidak dapat diubah.' }),
      { status: 422, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const nextStatus: EventStatus = event.status === 'APPROVED' ? 'CLOSED' : 'APPROVED';
  await db.update(events).set({ status: nextStatus }).where(eq(events.id, event.id));

  await logAudit({
    action: 'TOGGLE_STATUS',
    detail: `Status presensi kegiatan '${event.title}' diubah menjadi ${EVENT_STATUS_LABELS[nextStatus]}`,
    username: user.username,
    ipAddress: getClientIp(request, clientAddress),
  });

  const isOpen = nextStatus === 'APPROVED';
  return new Response(
    JSON.stringify({
      success: true,
      isOpen,
      status: nextStatus,
      badgeLabel: EVENT_STATUS_LABELS[nextStatus],
      message: isOpen
        ? `Presensi kegiatan '${event.title}' berhasil dibuka kembali.`
        : `Presensi kegiatan '${event.title}' berhasil ditutup.`,
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
};
