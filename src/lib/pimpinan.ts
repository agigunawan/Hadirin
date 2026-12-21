import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { appConfigs, signatories } from '@/db/schema';

export interface PimpinanProfile {
  name: string;
  nip: string;
  position: string;
  signature: string | null;
  dateText?: string | null;
}

const DEFAULT_PIMPINAN_PROFILE: PimpinanProfile = {
  name: 'Kepala Balai Besar Kekarantinaan Kesehatan Tanjung Priok',
  nip: '-',
  position: 'Kepala Balai',
  signature: null,
  dateText: null,
};

export async function getDefaultAppPimpinan(): Promise<PimpinanProfile> {
  const row = await db.query.appConfigs.findFirst({
    where: eq(appConfigs.configKey, 'INFO_PIMPINAN'),
  });
  if (!row) return DEFAULT_PIMPINAN_PROFILE;
  const val = row.configValue as Partial<PimpinanProfile>;
  return {
    name: val.name ?? DEFAULT_PIMPINAN_PROFILE.name,
    nip: val.nip ?? DEFAULT_PIMPINAN_PROFILE.nip,
    position: val.position ?? DEFAULT_PIMPINAN_PROFILE.position,
    signature: val.signature ?? null,
    dateText: val.dateText ?? null,
  };
}

export async function resolveEventPimpinan(event: {
  createdBy: string;
  pimpinanName: string | null;
  pimpinanNip: string | null;
  pimpinanPosition: string | null;
  pimpinanSignature: string | null;
  pimpinanDateText: string | null;
}): Promise<PimpinanProfile> {
  if (event.pimpinanName) {
    return {
      name: event.pimpinanName,
      nip: event.pimpinanNip ?? '-',
      position: event.pimpinanPosition ?? '-',
      signature: event.pimpinanSignature ?? null,
      dateText: event.pimpinanDateText ?? null,
    };
  }

  const creatorSignatory = await db.query.signatories.findFirst({
    where: and(
      eq(signatories.userId, event.createdBy),
      eq(signatories.isDefault, true)
    ),
    orderBy: [desc(signatories.updatedAt)],
  });

  if (creatorSignatory) {
    return {
      name: creatorSignatory.name,
      nip: creatorSignatory.nip,
      position: creatorSignatory.position,
      signature: creatorSignatory.signatureData ?? null,
      dateText: event.pimpinanDateText ?? null,
    };
  }

  return getDefaultAppPimpinan();
}
