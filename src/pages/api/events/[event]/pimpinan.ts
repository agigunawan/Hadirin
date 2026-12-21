import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { events } from '@/db/schema';
import { logAudit } from '@/lib/audit';
import { getClientIp } from '@/lib/request';

const schema = z.object({
  pimpinan_name: z.string().trim().min(1, 'Nama pimpinan wajib diisi.').max(150),
  pimpinan_nip: z.string().trim().min(1, 'NIP / NIK pimpinan wajib diisi.').max(50),
  pimpinan_position: z.string().trim().min(1, 'Jabatan penandatangan wajib diisi.').max(150),
  pimpinan_date_text: z.string().trim().max(150).optional().nullable(),
  pimpinan_signature: z
    .string()
    .max(2_097_152)
    .regex(
      /^data:image\/(png|jpe?g);base64,/,
      'Format tanda tangan pimpinan tidak valid (harus PNG atau JPG).'
    ),
});

export const POST: APIRoute = async ({ params, locals, request, clientAddress }) => {
  const user = locals.user;
  if (!user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const eventId = params.event ?? '';
  const event = await db.query.events.findFirst({ where: eq(events.id, eventId) });
  if (!event) {
    return new Response(JSON.stringify({ error: 'Kegiatan tidak ditemukan' }), { status: 404 });
  }

  if (event.createdBy !== user.id && user.role !== 'SUPER_ADMIN') {
    return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ error: parsed.error.issues[0]?.message ?? 'Input tidak valid.' }),
      { status: 400 }
    );
  }

  await db
    .update(events)
    .set({
      pimpinanName: parsed.data.pimpinan_name,
      pimpinanNip: parsed.data.pimpinan_nip,
      pimpinanPosition: parsed.data.pimpinan_position,
      pimpinanDateText: parsed.data.pimpinan_date_text || null,
      pimpinanSignature: parsed.data.pimpinan_signature,
    })
    .where(eq(events.id, event.id));

  await logAudit({
    action: 'SET_TTD_PIMPINAN',
    detail: `User ${user.name} memperbarui profil dan tanda tangan pengesahan pimpinan kegiatan '${event.title}'`,
    username: user.username,
    ipAddress: getClientIp(request, clientAddress),
  });

  return new Response(JSON.stringify({ success: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
};
