import type { APIRoute } from 'astro';
import { getBookedRoomsForSlot } from '@/lib/collision';
import { timeToMinutes } from '@/lib/time';

export const GET: APIRoute = async ({ locals, url }) => {
  const user = locals.user;
  if (!user || (user.role !== 'ADMIN_TIM_KERJA' && user.role !== 'SUPER_ADMIN')) {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const eventDate = (url.searchParams.get('date') ?? '').trim();
  const startTime = (url.searchParams.get('start') ?? '').trim();
  const endTime = (url.searchParams.get('end') ?? '').trim();
  const excludeEventId = (url.searchParams.get('excludeEventId') ?? '').trim() || undefined;

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) ||
    !/^\d{2}:\d{2}$/.test(startTime) ||
    !/^\d{2}:\d{2}$/.test(endTime)
  ) {
    return new Response(JSON.stringify({ bookedRooms: {} }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const bookedRooms = await getBookedRoomsForSlot({
    eventDate,
    startMinutes: timeToMinutes(startTime),
    endMinutes: timeToMinutes(endTime),
    excludeEventId,
  });

  return new Response(JSON.stringify({ bookedRooms }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};
