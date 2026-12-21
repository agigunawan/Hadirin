import crypto from 'node:crypto';
import { and, count, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { auditLogs, events, rooms, users, workLocations } from '@/db/schema';
import { logAudit } from '@/lib/audit';
import { hashPassword } from '@/lib/auth';
import { hasCollision } from '@/lib/collision';
import { LOCATION_TYPES, stripHtmlTags } from '@/lib/enums';
import { updateGeofenceConfig } from '@/lib/geofence';

export interface AdminMutationOutcome {
  status: number;
  kind: 'success' | 'info' | 'error';
  message: string;
}

export async function handleSuperAdminEventAction(params: {
  formData: FormData;
  actor: App.SessionUser;
  ipAddress: string;
}): Promise<AdminMutationOutcome | null> {
  const { formData, actor, ipAddress } = params;
  const action = String(formData.get('_action') ?? '');
  if (!['approve', 'reject', 'delete'].includes(action)) return null;

  const eventId = String(formData.get('event_id') ?? '');
  const target = await db.query.events.findFirst({ where: eq(events.id, eventId) });
  if (!target) {
    return { status: 404, kind: 'error', message: 'Kegiatan tidak ditemukan.' };
  }

  if (action === 'approve') {
    if (target.status !== 'PENDING') {
      return {
        status: 422,
        kind: 'error',
        message: 'Hanya kegiatan berstatus Menunggu Persetujuan yang dapat disetujui.',
      };
    }

    const collision = await hasCollision({
      roomId: target.roomId,
      eventDate: target.eventDate,
      startMinutes: target.startMinutes,
      endMinutes: target.endMinutes,
      excludeEventId: target.id,
      onlyApproved: true,
    });
    if (collision) {
      return {
        status: 422,
        kind: 'error',
        message:
          'Tidak dapat menyetujui kegiatan. Terdeteksi bentrok jadwal dengan kegiatan yang sudah disetujui pada ruangan ini.',
      };
    }

    await db.transaction(async (tx) => {
      await tx
        .update(events)
        .set({
          status: 'APPROVED',
          rejectionNote: null,
          qrToken: target.qrToken || crypto.randomUUID(),
        })
        .where(eq(events.id, target.id));

      await tx.insert(auditLogs).values({
        username: actor.username,
        action: 'APPROVE_KEGIATAN',
        detail: `Super Admin ${actor.name} menyetujui kegiatan '${target.title}' (ID: ${target.id})`,
        ipAddress,
      });
    });

    return {
      status: 302,
      kind: 'success',
      message: `Kegiatan '${target.title}' disetujui dan QR Token aktif.`,
    };
  }

  if (action === 'reject') {
    const rejectionNote = stripHtmlTags(String(formData.get('rejection_note') ?? ''));
    if (!rejectionNote) {
      return {
        status: 422,
        kind: 'error',
        message: 'Catatan alasan penolakan wajib diisi agar pengaju dapat memperbaiki kegiatan.',
      };
    }
    if (target.status !== 'PENDING') {
      return {
        status: 422,
        kind: 'error',
        message: 'Hanya kegiatan berstatus Menunggu Persetujuan yang dapat ditolak.',
      };
    }

    await db.transaction(async (tx) => {
      await tx
        .update(events)
        .set({ status: 'REJECTED', rejectionNote })
        .where(eq(events.id, target.id));

      await tx.insert(auditLogs).values({
        username: actor.username,
        action: 'REJECT_KEGIATAN',
        detail: `Super Admin ${actor.name} menolak kegiatan '${target.title}': ${rejectionNote}`,
        ipAddress,
      });
    });

    return {
      status: 302,
      kind: 'info',
      message: `Kegiatan '${target.title}' telah ditolak dengan catatan.`,
    };
  }

  await db.delete(events).where(eq(events.id, target.id));
  await logAudit({
    action: 'DELETE_KEGIATAN',
    detail: `Super Admin ${actor.name} menghapus data kegiatan '${target.title}' (${target.workUnit})`,
    username: actor.username,
    ipAddress,
  });
  return {
    status: 302,
    kind: 'success',
    message: `Data kegiatan '${target.title}' berhasil dihapus dari sistem.`,
  };
}

const roomSchema = z.object({
  name: z.string().min(1, 'Nama ruang rapat wajib diisi.').max(100),
  capacity: z.number().int().min(1).max(1000),
});

export async function handleRoomAction(params: {
  formData: FormData;
  actor: App.SessionUser;
  ipAddress: string;
}): Promise<AdminMutationOutcome | null> {
  const { formData, actor, ipAddress } = params;
  const action = String(formData.get('_action') ?? '');
  const getStr = (k: string) => String(formData.get(k) ?? '').trim();

  if (action === 'create') {
    const parsed = roomSchema.safeParse({
      name: stripHtmlTags(getStr('name')),
      capacity: Number(getStr('capacity')),
    });
    if (!parsed.success) {
      return {
        status: 422,
        kind: 'error',
        message: 'Nama ruang rapat (maks 100 karakter) dan kapasitas (1–1000) wajib valid.',
      };
    }

    const dup = await db.query.rooms.findFirst({ where: eq(rooms.name, parsed.data.name) });
    if (dup) {
      return { status: 422, kind: 'error', message: 'Nama ruang rapat sudah digunakan.' };
    }

    await db.insert(rooms).values({
      id: crypto.randomUUID(),
      name: parsed.data.name,
      capacity: parsed.data.capacity,
      isActive: formData.get('is_active') === '1',
    });

    await logAudit({
      action: 'CREATE_ROOM',
      detail: `Super Admin ${actor.name} menambahkan ruang rapat baru '${parsed.data.name}' (Kapasitas: ${parsed.data.capacity} kursi).`,
      username: actor.username,
      ipAddress,
    });
    return {
      status: 302,
      kind: 'success',
      message: `Ruang rapat '${parsed.data.name}' berhasil ditambahkan ke dalam sistem.`,
    };
  }

  if (!['update', 'toggle_status', 'delete'].includes(action)) return null;

  const target = await db.query.rooms.findFirst({ where: eq(rooms.id, getStr('room_id')) });
  if (!target) {
    return { status: 404, kind: 'error', message: 'Ruang rapat tidak ditemukan.' };
  }

  if (action === 'update') {
    const parsed = roomSchema.safeParse({
      name: stripHtmlTags(getStr('name')),
      capacity: Number(getStr('capacity')),
    });
    if (!parsed.success) {
      return {
        status: 422,
        kind: 'error',
        message: 'Nama ruang rapat dan kapasitas (1–1000) wajib valid.',
      };
    }

    const dup = await db.query.rooms.findFirst({
      where: and(eq(rooms.name, parsed.data.name), ne(rooms.id, target.id)),
    });
    if (dup) {
      return {
        status: 422,
        kind: 'error',
        message: 'Nama ruang rapat sudah digunakan oleh ruangan lain.',
      };
    }

    await db
      .update(rooms)
      .set({
        name: parsed.data.name,
        capacity: parsed.data.capacity,
        isActive: formData.get('is_active') === '1',
      })
      .where(eq(rooms.id, target.id));

    await logAudit({
      action: 'UPDATE_ROOM',
      detail: `Super Admin ${actor.name} memperbarui data ruang rapat '${target.name}' -> '${parsed.data.name}' (${parsed.data.capacity} kursi).`,
      username: actor.username,
      ipAddress,
    });
    return {
      status: 302,
      kind: 'success',
      message: `Data ruang rapat '${parsed.data.name}' berhasil diperbarui.`,
    };
  }

  if (action === 'toggle_status') {
    const nextActive = !target.isActive;
    await db.update(rooms).set({ isActive: nextActive }).where(eq(rooms.id, target.id));
    const statusText = nextActive ? 'diaktifkan' : 'dinonaktifkan';
    await logAudit({
      action: 'UPDATE_ROOM_STATUS',
      detail: `Super Admin ${actor.name} mengubah status ruang rapat '${target.name}' menjadi ${statusText}.`,
      username: actor.username,
      ipAddress,
    });
    return {
      status: 302,
      kind: 'success',
      message: `Status ruang rapat '${target.name}' berhasil ${statusText}.`,
    };
  }

  const [{ evCount }] = await db
    .select({ evCount: count() })
    .from(events)
    .where(eq(events.roomId, target.id));

  if (Number(evCount) > 0) {
    return {
      status: 422,
      kind: 'error',
      message: `Ruang rapat '${target.name}' tidak dapat dihapus karena masih memiliki ${evCount} riwayat kegiatan. Nonaktifkan saja bila tidak lagi dipakai.`,
    };
  }

  await db.delete(rooms).where(eq(rooms.id, target.id));
  await logAudit({
    action: 'DELETE_ROOM',
    detail: `Super Admin ${actor.name} menghapus ruang rapat '${target.name}'.`,
    username: actor.username,
    ipAddress,
  });
  return {
    status: 302,
    kind: 'success',
    message: `Ruang rapat '${target.name}' berhasil dihapus.`,
  };
}

const userBaseSchema = z.object({
  name: z.string().min(1).max(100),
  username: z.string().min(1).max(50).regex(/^[a-z0-9_-]+$/),
  email: z.string().email().max(150).nullable(),
  workUnit: z.string().min(1).max(100),
});

export async function handleAdminUserAction(params: {
  formData: FormData;
  actor: App.SessionUser;
  ipAddress: string;
}): Promise<AdminMutationOutcome | null> {
  const { formData, actor, ipAddress } = params;
  const action = String(formData.get('_action') ?? '');
  const getStr = (k: string) => String(formData.get(k) ?? '').trim();

  if (action === 'create') {
    const emailRaw = getStr('email').toLowerCase();
    const parsed = userBaseSchema.safeParse({
      name: stripHtmlTags(getStr('name')),
      username: getStr('username').toLowerCase(),
      email: emailRaw || null,
      workUnit: stripHtmlTags(getStr('work_unit')),
    });
    const password = String(formData.get('password') ?? '');
    const passwordConfirm = String(formData.get('password_confirmation') ?? '');

    if (!parsed.success) {
      return {
        status: 422,
        kind: 'error',
        message: 'Nama, username (huruf/angka/-/_), email, dan tim kerja wajib valid.',
      };
    }
    if (password.length < 8 || password !== passwordConfirm) {
      return {
        status: 422,
        kind: 'error',
        message: 'Password minimal 8 karakter dan konfirmasi harus cocok.',
      };
    }

    const dupUser = await db.query.users.findFirst({
      where: eq(users.username, parsed.data.username),
    });
    if (dupUser) {
      return { status: 422, kind: 'error', message: 'Username tersebut sudah digunakan.' };
    }
    if (parsed.data.email) {
      const dupEmail = await db.query.users.findFirst({
        where: eq(users.email, parsed.data.email),
      });
      if (dupEmail) {
        return { status: 422, kind: 'error', message: 'Alamat email tersebut sudah terdaftar.' };
      }
    }

    await db.insert(users).values({
      id: crypto.randomUUID(),
      name: parsed.data.name,
      username: parsed.data.username,
      email: parsed.data.email,
      workUnit: parsed.data.workUnit,
      password: await hashPassword(password),
      role: 'ADMIN_TIM_KERJA',
    });

    await logAudit({
      action: 'CREATE_USER',
      detail: `Super Admin ${actor.name} membuat akun Admin Tim Kerja baru: '${parsed.data.name}' (@${parsed.data.username}) untuk unit '${parsed.data.workUnit}'.`,
      username: actor.username,
      ipAddress,
    });
    return {
      status: 302,
      kind: 'success',
      message: `Akun Admin Tim Kerja '${parsed.data.name}' (@${parsed.data.username}) berhasil dibuat.`,
    };
  }

  if (!['update', 'delete'].includes(action)) return null;

  const target = await db.query.users.findFirst({ where: eq(users.id, getStr('user_id')) });
  if (!target) {
    return { status: 404, kind: 'error', message: 'Akun tidak ditemukan.' };
  }
  if (target.role !== 'ADMIN_TIM_KERJA') {
    return {
      status: 403,
      kind: 'error',
      message: 'Hanya akun Admin Tim Kerja yang dapat dikelola di menu ini.',
    };
  }

  if (action === 'update') {
    const emailRaw = getStr('email').toLowerCase();
    const parsed = userBaseSchema.safeParse({
      name: stripHtmlTags(getStr('name')),
      username: getStr('username').toLowerCase(),
      email: emailRaw || null,
      workUnit: stripHtmlTags(getStr('work_unit')),
    });
    const password = String(formData.get('password') ?? '');
    const passwordConfirm = String(formData.get('password_confirmation') ?? '');

    if (!parsed.success) {
      return {
        status: 422,
        kind: 'error',
        message: 'Nama, username, email, dan tim kerja wajib valid.',
      };
    }
    if (password && (password.length < 8 || password !== passwordConfirm)) {
      return {
        status: 422,
        kind: 'error',
        message: 'Password baru minimal 8 karakter dan konfirmasi harus cocok.',
      };
    }

    const dupUser = await db.query.users.findFirst({
      where: and(eq(users.username, parsed.data.username), ne(users.id, target.id)),
    });
    if (dupUser) {
      return { status: 422, kind: 'error', message: 'Username tersebut sudah digunakan.' };
    }
    if (parsed.data.email) {
      const dupEmail = await db.query.users.findFirst({
        where: and(eq(users.email, parsed.data.email), ne(users.id, target.id)),
      });
      if (dupEmail) {
        return { status: 422, kind: 'error', message: 'Alamat email tersebut sudah terdaftar.' };
      }
    }

    await db
      .update(users)
      .set({
        name: parsed.data.name,
        username: parsed.data.username,
        email: parsed.data.email,
        workUnit: parsed.data.workUnit,
        password: password ? await hashPassword(password) : target.password,
        rememberToken: password
          ? crypto.randomBytes(30).toString('hex')
          : target.rememberToken,
      })
      .where(eq(users.id, target.id));

    await logAudit({
      action: 'UPDATE_USER',
      detail: password
        ? `Super Admin ${actor.name} mereset password dan memperbarui akun Admin Tim Kerja: '${parsed.data.name}' (@${parsed.data.username}).`
        : `Super Admin ${actor.name} memperbarui data akun Admin Tim Kerja: '${parsed.data.name}' (@${parsed.data.username}).`,
      username: actor.username,
      ipAddress,
    });
    return {
      status: 302,
      kind: 'success',
      message: `Data akun Admin Tim Kerja '${parsed.data.name}' berhasil diperbarui.`,
    };
  }

  const [{ evCount }] = await db
    .select({ evCount: count() })
    .from(events)
    .where(eq(events.createdBy, target.id));

  if (Number(evCount) > 0) {
    return {
      status: 422,
      kind: 'error',
      message: `Akun '${target.name}' tidak dapat dihapus karena memiliki ${evCount} kegiatan yang tersimpan di sistem.`,
    };
  }

  await db.delete(users).where(eq(users.id, target.id));
  await logAudit({
    action: 'DELETE_USER',
    detail: `Super Admin ${actor.name} menghapus akun Admin Tim Kerja: '${target.name}' (@${target.username}).`,
    username: actor.username,
    ipAddress,
  });
  return {
    status: 302,
    kind: 'success',
    message: `Akun Admin Tim Kerja '${target.name}' (@${target.username}) berhasil dihapus.`,
  };
}

const locationSchema = z.object({
  name: z.string().min(1).max(150),
  code: z.string().max(50).nullable(),
  type: z.enum(LOCATION_TYPES),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  radiusMeters: z.number().int().min(10).max(5000),
  address: z.string().max(255).nullable(),
});

export async function handleConfigAction(params: {
  formData: FormData;
  actor: App.SessionUser;
  ipAddress: string;
}): Promise<AdminMutationOutcome | null> {
  const { formData, actor, ipAddress } = params;
  const action = String(formData.get('_action') ?? '');
  const getStr = (k: string) => String(formData.get(k) ?? '').trim();

  if (action === 'update_geofence') {
    await updateGeofenceConfig({
      is_enabled: formData.get('is_enabled') === '1',
      enforce_restriction: formData.get('enforce_restriction') === '1',
      strict_mode: formData.get('strict_mode') === '1',
      default_radius_meters: Number(getStr('default_radius_meters') || 50),
      office_center_name:
        stripHtmlTags(getStr('office_center_name')) ||
        'Gedung Kantor Utama BBKK Tanjung Priok',
    });

    await logAudit({
      action: 'UPDATE_GEOFENCE_CONFIG',
      detail: `Super Admin ${actor.name} memperbarui pengaturan kebijakan Geofencing.`,
      username: actor.username,
      ipAddress,
    });
    return {
      status: 302,
      kind: 'success',
      message: 'Pengaturan kebijakan Geofencing berhasil disimpan.',
    };
  }

  if (action === 'create_location' || action === 'update_location') {
    const parsed = locationSchema.safeParse({
      name: stripHtmlTags(getStr('name')),
      code: stripHtmlTags(getStr('code')) || null,
      type: getStr('type'),
      latitude: Number(getStr('latitude')),
      longitude: Number(getStr('longitude')),
      radiusMeters: Number(getStr('radius_meters')),
      address: stripHtmlTags(getStr('address')) || null,
    });
    if (!parsed.success) {
      return {
        status: 422,
        kind: 'error',
        message: 'Data lokasi kerja atau koordinat tidak valid.',
      };
    }

    const isActive = formData.get('is_active') === '1';

    if (action === 'create_location') {
      await db.insert(workLocations).values({
        id: crypto.randomUUID(),
        name: parsed.data.name,
        code: parsed.data.code,
        type: parsed.data.type,
        latitude: parsed.data.latitude.toFixed(7),
        longitude: parsed.data.longitude.toFixed(7),
        radiusMeters: parsed.data.radiusMeters,
        address: parsed.data.address,
        isActive,
      });

      await logAudit({
        action: 'CREATE_WORK_LOCATION',
        detail: `Super Admin ${actor.name} menambahkan lokasi kerja baru '${parsed.data.name}' (Radius: ${parsed.data.radiusMeters}m).`,
        username: actor.username,
        ipAddress,
      });
      return {
        status: 302,
        kind: 'success',
        message: `Titik lokasi kerja '${parsed.data.name}' berhasil ditambahkan ke sistem.`,
      };
    }

    const target = await db.query.workLocations.findFirst({
      where: eq(workLocations.id, getStr('location_id')),
    });
    if (!target) {
      return { status: 404, kind: 'error', message: 'Lokasi tidak ditemukan.' };
    }

    await db
      .update(workLocations)
      .set({
        name: parsed.data.name,
        code: parsed.data.code,
        type: parsed.data.type,
        latitude: parsed.data.latitude.toFixed(7),
        longitude: parsed.data.longitude.toFixed(7),
        radiusMeters: parsed.data.radiusMeters,
        address: parsed.data.address,
        isActive,
      })
      .where(eq(workLocations.id, target.id));

    await logAudit({
      action: 'UPDATE_WORK_LOCATION',
      detail: `Super Admin ${actor.name} memperbarui titik lokasi kerja '${target.name}'.`,
      username: actor.username,
      ipAddress,
    });
    return {
      status: 302,
      kind: 'success',
      message: `Data titik lokasi kerja '${parsed.data.name}' berhasil diperbarui.`,
    };
  }

  if (!['toggle_location', 'delete_location'].includes(action)) return null;

  const target = await db.query.workLocations.findFirst({
    where: eq(workLocations.id, getStr('location_id')),
  });
  if (!target) {
    return { status: 404, kind: 'error', message: 'Lokasi tidak ditemukan.' };
  }

  if (action === 'toggle_location') {
    const nextActive = !target.isActive;
    await db
      .update(workLocations)
      .set({ isActive: nextActive })
      .where(eq(workLocations.id, target.id));
    const statusText = nextActive ? 'diaktifkan' : 'dinonaktifkan';
    await logAudit({
      action: 'UPDATE_WORK_LOCATION_STATUS',
      detail: `Super Admin ${actor.name} mengubah status lokasi '${target.name}' menjadi ${statusText}.`,
      username: actor.username,
      ipAddress,
    });
    return {
      status: 302,
      kind: 'success',
      message: `Status lokasi '${target.name}' berhasil ${statusText}.`,
    };
  }

  await db.delete(workLocations).where(eq(workLocations.id, target.id));
  await logAudit({
    action: 'DELETE_WORK_LOCATION',
    detail: `Super Admin ${actor.name} menghapus titik lokasi kerja '${target.name}'.`,
    username: actor.username,
    ipAddress,
  });
  return {
    status: 302,
    kind: 'success',
    message: `Titik lokasi kerja '${target.name}' berhasil dihapus dari sistem.`,
  };
}
