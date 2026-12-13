import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  doublePrecision,
  numeric,
  boolean,
  integer,
  index,
  uniqueIndex,
  check,
  primaryKey,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { BookingStatusEnum, TRANSIT_SOURCE, TransitMileStonesEnum } from '../utils/constants.js';

const inList = (col, obj) =>
  sql`${col} in (${sql.raw(
    Object.values(obj)
      .map((v) => `'${v}'`)
      .join(','),
  )})`;

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  role: varchar('role', { length: 20 }).notNull(),
  refreshToken: varchar('refresh_token_hash', { length: 64 }),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const emailVerificationTokens = pgTable(
  'email_verification_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('email_verif_user_idx').on(t.userId)],
);

export const shipperProfile = pgTable('shipper_profile', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  companyName: varchar('company_name', { length: 255 }),
  companyAddress: text('company_address'),
  contact: varchar('contact', { length: 30 }),
});

export const lspProfile = pgTable('lsp_profile', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  companyName: varchar('company_name', { length: 255 }),
  companyAddress: text('company_address'),
  contact: varchar('contact', { length: 30 }),
  approvalStatus: varchar('approval_status', { length: 20 }).notNull().default('PENDING'),
});

export const terminals = pgTable('terminals', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 255 }).notNull().unique(),
  city: varchar('city', { length: 100 }),
  country: varchar('country', { length: 100 }),
});

export const containers = pgTable(
  'containers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    lspId: uuid('lsp_id')
      .notNull()
      .references(() => lspProfile.userId),

    originTerminal: varchar('origin_terminal', { length: 255 })
      .notNull()
      .references(() => terminals.name),
    destinationTerminal: varchar('destination_terminal', { length: 255 })
      .notNull()
      .references(() => terminals.name),
    containerType: varchar('container_type', { length: 20 }).notNull(),

    departureAt: timestamp('departure_at', { withTimezone: true }).notNull(),
    cutoffAt: timestamp('cutoff_at', { withTimezone: true }).notNull(),
    estimatedArrivalAt: timestamp('estimated_arrival_at', { withTimezone: true }).notNull(),

    containerLength: doublePrecision('container_length').notNull(),
    containerWidth: doublePrecision('container_width').notNull(),
    containerHeight: doublePrecision('container_height').notNull(),

    totalCbm: doublePrecision('total_cbm').notNull(),
    availableCbm: doublePrecision('available_cbm').notNull(),
    totalWeightKg: doublePrecision('total_weight_kg').notNull(),
    availableWeightKg: doublePrecision('available_weight_kg').notNull(),
    minCbmRequired: doublePrecision('min_cbm_required').notNull(),

    pricePerCbm: numeric('price_per_cbm', { precision: 12, scale: 2 }).notNull(),

    categoriesAllowed: text('categories_allowed').array(),
    isActive: boolean('is_active').notNull().default(true),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index('containers_search_idx').on(t.originTerminal, t.destinationTerminal, t.departureAt),
    index('containers_lsp_idx').on(t.lspId),
    check(
      'containers_cbm_range',
      sql`${t.availableCbm} >= 0 and ${t.availableCbm} <= ${t.totalCbm}`,
    ),
    check(
      'containers_weight_range',
      sql`${t.availableWeightKg} >= 0 and ${t.availableWeightKg} <= ${t.totalWeightKg}`,
    ),
    check('containers_arrival_after_departure', sql`${t.estimatedArrivalAt} > ${t.departureAt}`),
  ],
);

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    containerId: uuid('container_id')
      .notNull()
      .references(() => containers.id),
    shipperId: uuid('shipper_id')
      .notNull()
      .references(() => shipperProfile.userId),

    cargoLength: doublePrecision('cargo_length'),
    cargoWidth: doublePrecision('cargo_width'),
    cargoHeight: doublePrecision('cargo_height'),
    cargoWeightKg: doublePrecision('cargo_weight_kg').notNull(),
    cargoCategory: varchar('cargo_category', { length: 100 }),
    instructions: text('instructions'),

    bookedCbm: doublePrecision('booked_cbm').notNull(),

    ratePerCbm: numeric('rate_per_cbm', { precision: 12, scale: 2 }).notNull(),
    totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull(),

    consigneeName: varchar('consignee_name', { length: 255 }),
    consigneeCompany: varchar('consignee_company', { length: 255 }),
    consigneeEmail: varchar('consignee_email', { length: 255 }),
    consigneePhone: varchar('consignee_phone', { length: 30 }),

    status: varchar('status', { length: 30 }).notNull(),
    holdExpiresAt: timestamp('hold_expires_at', { withTimezone: true }),
    holdExtendedAt: timestamp('hold_extended_at', { withTimezone: true }),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),

    deliveryCode: varchar('delivery_code', { length: 10 }),
    deliveryCodeAttempts: integer('delivery_code_attempts').notNull().default(0),
    deliveryLockedUntil: timestamp('delivery_locked_until', { withTimezone: true }),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index('bookings_created_idx').on(t.createdAt.desc()),
    index('bookings_container_idx').on(t.containerId),
    index('bookings_shipper_idx').on(t.shipperId),
    index('bookings_status_hold_idx').on(t.status, t.holdExpiresAt),
    uniqueIndex('bookings_one_held_per_shipper_container')
      .on(t.shipperId, t.containerId)
      .where(sql`${t.status} = 'held'`),
    check('bookings_status_valid', inList(t.status, BookingStatusEnum)),
    check('bookings_cbm_positive', sql`${t.bookedCbm} > 0`),
    check('bookings_weight_positive', sql`${t.cargoWeightKg} > 0`),
  ],
);

export const transitStatus = pgTable(
  'transit_status',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    status: varchar('status', { length: 30 }).notNull(),
    source: varchar('source', { length: 20 }).notNull(),
    updatedBy: uuid('updated_by').references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('transit_booking_status_uq').on(t.bookingId, t.status),
    index('transit_booking_occurred_idx').on(t.bookingId, t.occurredAt.desc(), t.status),
    check('transit_status_valid', inList(t.status, TransitMileStonesEnum)),
    check('transit_source_valid', inList(t.source, TRANSIT_SOURCE)),
  ],
);

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    senderId: uuid('sender_id')
      .notNull()
      .references(() => users.id),
    message: text('message').notNull(),
    clientId: varchar('client_id', { length: 40 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [
    index('chat_booking_idx').on(t.bookingId, t.createdAt),
    uniqueIndex('chat_sender_client_uidx').on(t.senderId, t.clientId),
  ],
);

export const chatReads = pgTable(
  'chat_reads',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    lastReadAt: timestamp('last_read_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.bookingId] })],
);
