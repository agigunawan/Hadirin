import { and, eq, gt, inArray, lt, ne } from 'drizzle-orm';
import { db } from '@/db';
import { events } from '@/db/schema';
import type { EventStatus } from '@/lib/enums';
import { minutesToTime } from '@/lib/time';

export interface BookedRoomInfo {
  timeRange: string;
  status: EventStatus;
}

export interface CollisionCheckParams {
  roomId: string;
  eventDate: string;
  startMinutes: number;
  endMinutes: number;
  excludeEventId?: string;
  onlyApproved?: boolean;
}

function buildSlotOverlapConditions(params: {
  roomId?: string;
  eventDate: string;
  startMinutes: number;
  endMinutes: number;
  excludeEventId?: string;
  onlyApproved?: boolean;
}) {
  const statuses = params.onlyApproved ? ['APPROVED'] : ['APPROVED', 'PENDING'];
  const conditions = [
    eq(events.eventDate, params.eventDate),
    inArray(events.status, statuses),
    lt(events.startMinutes, params.endMinutes),
    gt(events.endMinutes, params.startMinutes),
  ];

  if (params.roomId) {
    conditions.push(eq(events.roomId, params.roomId));
  }
  if (params.excludeEventId) {
    conditions.push(ne(events.id, params.excludeEventId));
  }

  return conditions;
}

export async function getBookedRoomsForSlot(params: {
  eventDate: string;
  startMinutes: number;
  endMinutes: number;
  excludeEventId?: string;
}): Promise<Record<string, BookedRoomInfo>> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.eventDate) || params.endMinutes <= params.startMinutes) {
    return {};
  }

  const rows = await db
    .select({
      roomId: events.roomId,
      startMinutes: events.startMinutes,
      endMinutes: events.endMinutes,
      status: events.status,
    })
    .from(events)
    .where(and(...buildSlotOverlapConditions(params)));

  const booked: Record<string, BookedRoomInfo> = {};
  for (const row of rows) {
    if (!booked[row.roomId]) {
      booked[row.roomId] = {
        timeRange: `${minutesToTime(row.startMinutes)} - ${minutesToTime(row.endMinutes)} WIB`,
        status: row.status as EventStatus,
      };
    }
  }
  return booked;
}

export async function getConflictingEvents(params: CollisionCheckParams) {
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
    .where(and(...buildSlotOverlapConditions(params)));
}

export async function hasCollision(params: CollisionCheckParams): Promise<boolean> {
  const conflicts = await getConflictingEvents(params);
  return conflicts.length > 0;
}
