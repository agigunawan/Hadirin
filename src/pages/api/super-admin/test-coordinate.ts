import type { APIRoute } from 'astro';
import { z } from 'zod';
import { verifyLocation } from '@/lib/geofence';

const schema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const POST: APIRoute = async ({ locals, request }) => {
  if (!locals.user || locals.user.role !== 'SUPER_ADMIN') {
    return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: 'Koordinat tidak valid.' }), { status: 400 });
  }

  const result = await verifyLocation(parsed.data.latitude, parsed.data.longitude);
  const message = result.isValid
    ? result.matchedLocation
      ? `Koordinat berada di dalam radius presensi ${result.matchedLocation.name} (Jarak: ${result.nearestDistance}m <= ${result.allowedRadius}m).`
      : result.message ?? 'Koordinat berada dalam rentang valid.'
    : `Koordinat berada di luar radius lokasi terdekat ${result.nearestLocation?.name ?? '-'} (Jarak: ${result.nearestDistance}m, Maksimum: ${result.allowedRadius}m).`;

  return new Response(
    JSON.stringify({
      success: true,
      is_valid: result.isValid,
      nearest_name: result.nearestLocation?.name ?? 'Tidak ada',
      nearest_distance: result.nearestDistance,
      allowed_radius: result.allowedRadius,
      matched_name: result.matchedLocation?.name ?? null,
      message,
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
};
