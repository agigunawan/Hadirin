import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { signatories } from '@/db/schema';
import { logAudit } from '@/lib/audit';
import { stripHtmlTags } from '@/lib/enums';

const signatorySchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi.').max(150),
  nip: z.string().min(1, 'NIP wajib diisi.').max(50),
  position: z.string().min(1, 'Jabatan wajib diisi.').max(150),
});

export async function handleSignatoryAction(params: {
  formData: FormData;
  actor: App.SessionUser;
  ipAddress: string;
}): Promise<{ status: number; type: 'success' | 'error'; message: string } | null> {
  const { formData, actor, ipAddress } = params;
  const action = String(formData.get('_action') ?? '');
  const getStr = (k: string) => String(formData.get(k) ?? '').trim();

  if (action === 'create') {
    const parsed = signatorySchema.safeParse({
      name: stripHtmlTags(getStr('name')),
      nip: stripHtmlTags(getStr('nip')),
      position: stripHtmlTags(getStr('position')),
    });
    if (!parsed.success) {
      return {
        status: 400,
        type: 'error',
        message: parsed.error.issues[0]?.message ?? 'Nama, NIP, dan jabatan wajib diisi.',
      };
    }
    const signatureData = getStr('signature_data') || null;
    const isDefault = getStr('is_default') === '1';

    await db.transaction(async (tx) => {
      if (isDefault) {
        await tx
          .update(signatories)
          .set({ isDefault: false })
          .where(eq(signatories.userId, actor.id));
      }
      await tx.insert(signatories).values({
        id: crypto.randomUUID(),
        userId: actor.id,
        name: parsed.data.name,
        nip: parsed.data.nip,
        position: parsed.data.position,
        signatureData,
        isDefault,
      });
    });

    await logAudit({
      action: 'CREATE_SIGNATORY',
      detail: `User ${actor.name} menambahkan profil penandatangan '${parsed.data.name}'`,
      username: actor.username,
      ipAddress,
    });
    return {
      status: 302,
      type: 'success',
      message: `Profil penandatangan '${parsed.data.name}' berhasil ditambahkan.`,
    };
  }

  if (!['update', 'delete', 'set_default'].includes(action)) {
    return null;
  }

  const signatoryId = getStr('signatory_id');
  const target = await db.query.signatories.findFirst({
    where: eq(signatories.id, signatoryId),
  });
  if (!target) {
    return { status: 404, type: 'error', message: 'Profil tidak ditemukan.' };
  }
  if (target.userId !== actor.id && actor.role !== 'SUPER_ADMIN') {
    return { status: 403, type: 'error', message: 'Forbidden' };
  }

  if (action === 'update') {
    const parsed = signatorySchema.safeParse({
      name: stripHtmlTags(getStr('name')),
      nip: stripHtmlTags(getStr('nip')),
      position: stripHtmlTags(getStr('position')),
    });
    if (!parsed.success) {
      return {
        status: 400,
        type: 'error',
        message: parsed.error.issues[0]?.message ?? 'Nama, NIP, dan jabatan wajib diisi.',
      };
    }

    const signatureData = getStr('signature_data');
    const isDefault = getStr('is_default') === '1';

    await db.transaction(async (tx) => {
      if (isDefault) {
        await tx
          .update(signatories)
          .set({ isDefault: false })
          .where(eq(signatories.userId, target.userId));
      }
      await tx
        .update(signatories)
        .set({
          name: parsed.data.name,
          nip: parsed.data.nip,
          position: parsed.data.position,
          signatureData: signatureData || target.signatureData,
          isDefault,
        })
        .where(eq(signatories.id, target.id));
    });

    await logAudit({
      action: 'UPDATE_SIGNATORY',
      detail: `User ${actor.name} memperbarui profil penandatangan '${parsed.data.name}'`,
      username: actor.username,
      ipAddress,
    });
    return {
      status: 302,
      type: 'success',
      message: `Profil penandatangan '${parsed.data.name}' berhasil diperbarui.`,
    };
  }

  if (action === 'delete') {
    await db.delete(signatories).where(eq(signatories.id, target.id));
    await logAudit({
      action: 'DELETE_SIGNATORY',
      detail: `User ${actor.name} menghapus profil penandatangan '${target.name}'`,
      username: actor.username,
      ipAddress,
    });
    return {
      status: 302,
      type: 'success',
      message: `Penandatangan '${target.name}' berhasil dihapus.`,
    };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(signatories)
      .set({ isDefault: false })
      .where(eq(signatories.userId, target.userId));
    await tx
      .update(signatories)
      .set({ isDefault: true })
      .where(eq(signatories.id, target.id));
  });

  await logAudit({
    action: 'SET_DEFAULT_SIGNATORY',
    detail: `User ${actor.name} menetapkan '${target.name}' sebagai penandatangan default.`,
    username: actor.username,
    ipAddress,
  });
  return {
    status: 302,
    type: 'success',
    message: `'${target.name}' ditetapkan sebagai penandatangan default.`,
  };
}
