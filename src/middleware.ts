import { defineMiddleware } from 'astro:middleware';
import { SESSION_COOKIE_NAME, unsealSessionUser } from '@/lib/auth';

export const onRequest = defineMiddleware(async (context, next) => {
  const token = context.cookies.get(SESSION_COOKIE_NAME)?.value;
  context.locals.user = token ? await unsealSessionUser(token) : null;

  const { pathname } = context.url;

  if (pathname.startsWith('/super-admin')) {
    if (!context.locals.user) {
      return context.redirect('/login');
    }
    if (context.locals.user.role !== 'SUPER_ADMIN') {
      return new Response('Forbidden', { status: 403 });
    }
  }

  if (pathname.startsWith('/admin-tim-kerja')) {
    if (!context.locals.user) {
      return context.redirect('/login');
    }
    if (
      context.locals.user.role !== 'ADMIN_TIM_KERJA' &&
      context.locals.user.role !== 'SUPER_ADMIN'
    ) {
      return new Response('Forbidden', { status: 403 });
    }
  }

  const response = await next();
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(self), geolocation=(self), microphone=()'
  );
  return response;
});
