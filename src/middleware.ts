import { defineMiddleware } from 'astro:middleware';
import { SESSION_COOKIE_NAME, unsealSessionUser } from '@/lib/auth';

function writeRequestLog(params: {
  method: string;
  path: string;
  status: number;
  durationMs: number;
  role: string;
  vercelId: string | null;
  error?: unknown;
}) {
  if (params.path.startsWith('/_astro/')) return;

  const entry: Record<string, unknown> = {
    level: params.status >= 500 ? 'error' : params.status >= 400 ? 'warn' : 'info',
    event: params.error ? 'http_error' : 'http_request',
    method: params.method,
    path: params.path,
    status: params.status,
    durationMs: params.durationMs,
    role: params.role,
  };

  if (params.vercelId) {
    entry.vercelId = params.vercelId;
  }

  if (params.error) {
    entry.error =
      params.error instanceof Error ? params.error.message : String(params.error);
    if (params.error instanceof Error && params.error.stack) {
      entry.stack = params.error.stack;
    }
  }

  const line = JSON.stringify(entry);
  if (params.status >= 500 || params.error) {
    console.error(line);
  } else if (params.status >= 400) {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export const onRequest = defineMiddleware(async (context, next) => {
  const startedAt = Date.now();
  const { pathname } = context.url;
  const method = context.request.method;
  const vercelId = context.request.headers.get('x-vercel-id');

  const token = context.cookies.get(SESSION_COOKIE_NAME)?.value;
  context.locals.user = token ? await unsealSessionUser(token) : null;
  const role = context.locals.user?.role ?? 'ANONYMOUS';

  let response: Response;
  try {
    if (pathname.startsWith('/super-admin')) {
      if (!context.locals.user) {
        response = context.redirect('/login');
      } else if (context.locals.user.role !== 'SUPER_ADMIN') {
        response = new Response('Forbidden', { status: 403 });
      } else {
        response = await next();
      }
    } else if (pathname.startsWith('/admin-tim-kerja')) {
      if (!context.locals.user) {
        response = context.redirect('/login');
      } else if (
        context.locals.user.role !== 'ADMIN_TIM_KERJA' &&
        context.locals.user.role !== 'SUPER_ADMIN'
      ) {
        response = new Response('Forbidden', { status: 403 });
      } else {
        response = await next();
      }
    } else {
      response = await next();
    }
  } catch (err) {
    writeRequestLog({
      method,
      path: pathname,
      status: 500,
      durationMs: Date.now() - startedAt,
      role,
      vercelId,
      error: err,
    });
    throw err;
  }

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(self), geolocation=(self), microphone=()'
  );

  writeRequestLog({
    method,
    path: pathname,
    status: response.status,
    durationMs: Date.now() - startedAt,
    role,
    vercelId,
  });

  return response;
});
