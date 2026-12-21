import type { APIRoute } from 'astro';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { attendees, events } from '@/db/schema';

export const GET: APIRoute = async ({ params }) => {
  const token = params.token;
  if (!token) {
    return new Response(JSON.stringify({ error: 'Invalid token' }), { status: 400 });
  }

  const event = await db.query.events.findFirst({
    where: eq(events.qrToken, token),
  });

  if (!event) {
    return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
  }

  if (event.status !== 'APPROVED') {
    return new Response(JSON.stringify({ error: 'Session closed' }), { status: 403 });
  }

  const list = await db
    .select({
      id: attendees.id,
      fullName: attendees.fullName,
      agency: attendees.agency,
      position: attendees.position,
      createdAt: attendees.createdAt,
    })
    .from(attendees)
    .where(eq(attendees.eventId, event.id))
    .orderBy(desc(attendees.createdAt));

  return new Response(
    JSON.stringify({
      count: list.length,
      attendees: list.map((row) => ({
        ...row,
        createdAt: row.createdAt ? row.createdAt.toISOString() : '',
      })),
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    }
  );
};
