import {
  bigint,
  boolean,
  char,
  date,
  decimal,
  index,
  int,
  json,
  mediumtext,
  mysqlTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import type { StoredConfigFields } from '@/lib/config-fields';

export const users = mysqlTable('users', {
  id: char('id', { length: 36 }).primaryKey(),
  username: varchar('username', { length: 50 }).notNull().unique(),
  name: varchar('name', { length: 100 }).notNull(),
  email: varchar('email', { length: 255 }).unique(),
  password: varchar('password', { length: 255 }).notNull(),
  role: varchar('role', { length: 30 }).notNull().default('ADMIN_TIM_KERJA'),
  workUnit: varchar('work_unit', { length: 100 }),
  rememberToken: varchar('remember_token', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const rooms = mysqlTable('rooms', {
  id: char('id', { length: 36 }).primaryKey(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  capacity: int('capacity', { unsigned: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const events = mysqlTable(
  'events',
  {
    id: char('id', { length: 36 }).primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    roomId: char('room_id', { length: 36 })
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    eventDate: date('event_date', { mode: 'string' }).notNull(),
    startMinutes: smallint('start_minutes', { unsigned: true }).notNull(),
    endMinutes: smallint('end_minutes', { unsigned: true }).notNull(),
    workUnit: varchar('work_unit', { length: 100 }).notNull(),
    status: varchar('status', { length: 20 }).notNull().default('PENDING'),
    rejectionNote: text('rejection_note'),
    qrToken: char('qr_token', { length: 36 }).notNull().unique(),
    configFields: json('config_fields').$type<StoredConfigFields | null>(),
    createdBy: char('created_by', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    pimpinanName: varchar('pimpinan_name', { length: 150 }),
    pimpinanNip: varchar('pimpinan_nip', { length: 50 }),
    pimpinanPosition: varchar('pimpinan_position', { length: 150 }),
    pimpinanSignature: mediumtext('pimpinan_signature'),
    pimpinanDateText: varchar('pimpinan_date_text', { length: 150 }),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => [
    index('idx_events_collision').on(
      table.roomId,
      table.eventDate,
      table.startMinutes,
      table.endMinutes
    ),
    index('idx_events_date_status').on(table.eventDate, table.status),
  ]
);

export const attendees = mysqlTable(
  'attendees',
  {
    id: char('id', { length: 36 }).primaryKey(),
    eventId: char('event_id', { length: 36 })
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    fullName: varchar('full_name', { length: 150 }),
    agency: varchar('agency', { length: 150 }),
    isInternal: boolean('is_internal').notNull().default(true),
    gender: varchar('gender', { length: 20 }),
    nipOrId: varchar('nip_or_id', { length: 20 }),
    position: varchar('position', { length: 100 }),
    phone: varchar('phone', { length: 25 }),
    address: varchar('address', { length: 255 }),
    bankName: varchar('bank_name', { length: 50 }),
    bankAccountNo: varchar('bank_account_no', { length: 30 }),
    bankAccountName: varchar('bank_account_name', { length: 100 }),
    coordinates: varchar('coordinates', { length: 100 }),
    swafotoData: mediumtext('swafoto_data'),
    signatureData: mediumtext('signature_data').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('uq_attendee_event_nip').on(table.eventId, table.nipOrId),
    index('idx_attendees_event_created').on(table.eventId, table.createdAt),
  ]
);

export const evaluations = mysqlTable('evaluations', {
  id: char('id', { length: 36 }).primaryKey(),
  attendeeId: char('attendee_id', { length: 36 })
    .notNull()
    .unique()
    .references(() => attendees.id, { onDelete: 'cascade' }),
  rating: varchar('rating', { length: 20 }).notNull(),
  feedback: text('feedback'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const auditLogs = mysqlTable(
  'audit_logs',
  {
    id: bigint('id', { mode: 'number', unsigned: true })
      .autoincrement()
      .primaryKey(),
    timestamp: timestamp('timestamp').notNull().defaultNow(),
    username: varchar('username', { length: 50 }).notNull().default('Guest'),
    action: varchar('action', { length: 50 }).notNull(),
    detail: text('detail').notNull(),
    ipAddress: varchar('ip_address', { length: 45 }),
  },
  (table) => [
    index('idx_audit_logs_time_action').on(table.timestamp, table.action),
    index('idx_audit_logs_username').on(table.username),
  ]
);

export const appConfigs = mysqlTable('app_configs', {
  id: bigint('id', { mode: 'number', unsigned: true })
    .autoincrement()
    .primaryKey(),
  configKey: varchar('config_key', { length: 50 }).notNull().unique(),
  configValue: json('config_value').$type<object>().notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const workLocations = mysqlTable('work_locations', {
  id: char('id', { length: 36 }).primaryKey(),
  name: varchar('name', { length: 150 }).notNull(),
  code: varchar('code', { length: 50 }),
  type: varchar('type', { length: 50 }).notNull().default('WILKER'),
  latitude: decimal('latitude', { precision: 10, scale: 7 }).notNull(),
  longitude: decimal('longitude', { precision: 10, scale: 7 }).notNull(),
  radiusMeters: int('radius_meters', { unsigned: true }).notNull().default(50),
  address: text('address'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const signatories = mysqlTable(
  'signatories',
  {
    id: char('id', { length: 36 }).primaryKey(),
    userId: char('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 150 }).notNull(),
    nip: varchar('nip', { length: 50 }).notNull(),
    position: varchar('position', { length: 150 }).notNull(),
    signatureData: mediumtext('signature_data'),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => [
    index('idx_signatories_user_default').on(table.userId, table.isDefault),
  ]
);
