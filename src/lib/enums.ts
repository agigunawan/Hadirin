export const USER_ROLES = ['SUPER_ADMIN', 'ADMIN_TIM_KERJA'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const EVENT_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CLOSED'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const GENDERS = ['LAKI_LAKI', 'PEREMPUAN'] as const;
export type Gender = (typeof GENDERS)[number];

export const IKM_RATINGS = ['SANGAT_BAIK', 'BAIK', 'CUKUP', 'KURANG'] as const;
export type IkmRating = (typeof IKM_RATINGS)[number];

export const LOCATION_TYPES = ['KANTOR_INDUK', 'WILKER', 'POS_PELAYANAN'] as const;
export type LocationType = (typeof LOCATION_TYPES)[number];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN_TIM_KERJA: 'Admin Tim Kerja',
};

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  PENDING: 'Menunggu Persetujuan',
  APPROVED: 'Disetujui (Dibuka)',
  REJECTED: 'Ditolak',
  CLOSED: 'Ditutup',
};

export const EVENT_STATUS_BADGE_CLASSES: Record<EventStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-rose-100 text-rose-800 border-rose-200',
  CLOSED: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const LOCATION_TYPE_LABELS: Record<LocationType, string> = {
  KANTOR_INDUK: 'Kantor Induk',
  WILKER: 'Wilayah Kerja (Wilker)',
  POS_PELAYANAN: 'Pos Pelayanan',
};

export const IKM_RATING_META: Record<
  IkmRating,
  { label: string; score: number }
> = {
  SANGAT_BAIK: { label: 'Sangat Baik', score: 4 },
  BAIK: { label: 'Baik', score: 3 },
  CUKUP: { label: 'Cukup', score: 2 },
  KURANG: { label: 'Kurang', score: 1 },
};

export function stripHtmlTags(input: string): string {
  return input.replace(/<[^>]*>/g, '').trim();
}
