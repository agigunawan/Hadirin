import { and, eq, gt, inArray, lt, ne } from 'drizzle-orm';
import { db } from '@/db';
import { events } from '@/db/schema';

export interface CollisionCheckParams {
  roomId: string;
  eventDate: string;
  startMinutes: number;
  endMinutes: number;
  excludeEventId?: string;
  onlyApproved?: boolean;
}

export async function getConflictingEvents(params: CollisionCheckParams) {
  const statuses = params.onlyApproved ? ['APPROVED'] : ['APPROVED', 'PENDING'];
  const conditions = [
    eq(events.roomId, params.roomId),
    eq(events.eventDate, params.eventDate),
    inArray(events.status, statuses),
    lt(events.startMinutes, params.endMinutes),
    gt(events.endMinutes, params.startMinutes),
  ];

  if (params.excludeEventId) {
    conditions.push(ne(events.id, params.excludeEventId));
  }

  return db
    .select({
      id: events.id,
      title: events.title,
      startMinutes: events.startMinutes,
      endMinutes: events.endMinutes,
      status: events.status,
      workUnit: events.workUnit,
    })
    .from(events)
    .where(and(...conditions));
}

export async function hasCollision(params: CollisionCheckParams): Promise<boolean> {
  const conflicts = await getConflictingEvents(params);
  return conflicts.length > 0;
}
