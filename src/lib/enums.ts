export const USER_ROLES = ['SUPER_ADMIN', 'ADMIN_TIM_KERJA'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const EVENT_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CLOSED'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const GENDERS = ['LAKI_LAKI', 'PEREMPUAN'] as const;
export type Gender = (typeof GENDERS)[number];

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
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  APPROVED: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  REJECTED: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60',
  CLOSED: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700',
};

export const LOCATION_TYPE_LABELS: Record<LocationType, string> = {
  KANTOR_INDUK: 'Kantor Induk',
  WILKER: 'Wilayah Kerja (Wilker)',
  POS_PELAYANAN: 'Pos Pelayanan',
};

export function stripHtmlTags(input: string): string {
  return input.replace(/<[^>]*>/g, '').trim();
}
