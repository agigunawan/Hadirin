import { db } from '@/db';
import { auditLogs } from '@/db/schema';

export interface AuditLogInput {
  action: string;
  detail: string;
  username?: string;
  ipAddress?: string | null;
}

export async function logAudit(input: AuditLogInput): Promise<void> {
  await db.insert(auditLogs).values({
    username: input.username ?? 'Guest',
    action: input.action,
    detail: input.detail,
    ipAddress: input.ipAddress ?? null,
  });
}
