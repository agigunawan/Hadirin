import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { EncryptJWT, jwtDecrypt } from 'jose';
import type { AstroCookies } from 'astro';
import { and, count, eq, gte, or } from 'drizzle-orm';
import { db } from '@/db';
import { auditLogs } from '@/db/schema';
import type { UserRole } from '@/lib/enums';

export const SESSION_COOKIE_NAME = 'hadirin_session';
export const PRESENSI_VERIFIED_COOKIE = 'hadirin_presensi_verified';
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours
const RATE_LIMIT_MAX_ATTEMPTS = 10;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function getEncryptionKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('AUTH_SECRET environment variable must be set (min 16 chars) in production.');
    }
    return crypto.createHash('sha256').update('hadirin-dev-fallback-secret').digest();
  }
  return crypto.createHash('sha256').update(secret).digest();
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function sealSessionUser(user: App.SessionUser): Promise<string> {
  return new EncryptJWT({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    workUnit: user.workUnit,
  })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .encrypt(getEncryptionKey());
}

export async function unsealSessionUser(token: string): Promise<App.SessionUser | null> {
  try {
    const { payload } = await jwtDecrypt(token, getEncryptionKey());
    if (
      typeof payload.id !== 'string' ||
      typeof payload.username !== 'string' ||
      typeof payload.name !== 'string' ||
      (payload.role !== 'SUPER_ADMIN' && payload.role !== 'ADMIN_TIM_KERJA')
    ) {
      return null;
    }
    return {
      id: payload.id,
      username: payload.username,
      name: payload.name,
      role: payload.role as UserRole,
      workUnit: typeof payload.workUnit === 'string' ? payload.workUnit : null,
    };
  } catch {
    return null;
  }
}

export function setSessionCookie(cookies: AstroCookies, token: string): void {
  cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(cookies: AstroCookies): void {
  cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}

export async function addVerifiedAttendeeCookie(
  cookies: AstroCookies,
  attendeeId: string
): Promise<void> {
  const existing = await getVerifiedAttendeeIds(cookies);
  const next = Array.from(new Set([...existing, attendeeId])).slice(-20);
  const sealed = await new EncryptJWT({ ids: next })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuedAt()
    .setExpirationTime('8h')
    .encrypt(getEncryptionKey());

  cookies.set(PRESENSI_VERIFIED_COOKIE, sealed, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function getVerifiedAttendeeIds(cookies: AstroCookies): Promise<string[]> {
  const raw = cookies.get(PRESENSI_VERIFIED_COOKIE)?.value;
  if (!raw) return [];
  try {
    const { payload } = await jwtDecrypt(raw, getEncryptionKey());
    if (!Array.isArray(payload.ids)) return [];
    return payload.ids.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

export async function isLoginRateLimited(username: string, ipAddress: string): Promise<boolean> {
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const [row] = await db
    .select({ total: count() })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.action, 'FAILED_LOGIN'),
        gte(auditLogs.timestamp, since),
        or(eq(auditLogs.username, username.toLowerCase()), eq(auditLogs.ipAddress, ipAddress))
      )
    );

  return Number(row?.total ?? 0) >= RATE_LIMIT_MAX_ATTEMPTS;
}
