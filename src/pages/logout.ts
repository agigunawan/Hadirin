import type { APIRoute } from 'astro';
import { logAudit } from '@/lib/audit';
import { clearSessionCookie } from '@/lib/auth';
import { getClientIp } from '@/lib/request';

export const POST: APIRoute = async ({ locals, cookies, request, clientAddress, redirect }) => {
  if (locals.user) {
    await logAudit({
      action: 'LOGOUT',
      detail: `Pengguna ${locals.user.name} logout dari sistem.`,
      username: locals.user.username,
      ipAddress: getClientIp(request, clientAddress),
    });
  }

  clearSessionCookie(cookies);
  return redirect('/login?info=Anda+telah+berhasil+keluar.');
};
