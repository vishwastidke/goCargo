import { and, desc, eq, sql, inArray } from 'drizzle-orm';
import { db } from '../db/index.js';
import { bookings, containers } from '../db/schema.js';
import { BookingStatusEnum } from '../utils/constants.js';
import { COMMISSION_PERCENT } from '../utils/bookingConfig.js';

const pct = String(COMMISSION_PERCENT);

// commission = amount * pct / 100, rounded to 2 decimals (done in SQL, as numeric)
const commissionSql = sql`round(${bookings.totalAmount} * ${pct}::numeric / 100, 2)`;

const isDelivered = sql`${bookings.status} = ${BookingStatusEnum.DELIVERED}`;
const isConfirmed = sql`${bookings.status} = ${BookingStatusEnum.CONFIRMED}`;

export const getLspEarnings = async (lspId) => {
  const paidStatuses = [BookingStatusEnum.DELIVERED, BookingStatusEnum.CONFIRMED];

  // One row per container
  const items = await db
    .select({
      containerId: containers.id,
      originTerminal: containers.originTerminal,
      destinationTerminal: containers.destinationTerminal,
      departureAt: containers.departureAt,
      deliveredCount: sql`count(*) filter (where ${isDelivered})::int`,
      gross: sql`coalesce(sum(${bookings.totalAmount}) filter (where ${isDelivered}), 0)::text`,
      commission: sql`coalesce(sum(${commissionSql}) filter (where ${isDelivered}), 0)::text`,
      payout: sql`coalesce(sum(${bookings.totalAmount} - ${commissionSql}) filter (where ${isDelivered}), 0)::text`,
      upcomingCount: sql`count(*) filter (where ${isConfirmed})::int`,
      upcomingGross: sql`coalesce(sum(${bookings.totalAmount}) filter (where ${isConfirmed}), 0)::text`,
    })
    .from(bookings)
    .innerJoin(containers, eq(containers.id, bookings.containerId))
    .where(and(eq(containers.lspId, lspId), inArray(bookings.status, paidStatuses)))
    .groupBy(containers.id)
    .orderBy(desc(containers.departureAt));

  // Overall totals
  const [t] = await db
    .select({
      deliveredCount: sql`count(*) filter (where ${isDelivered})::int`,
      grossEarned: sql`coalesce(sum(${bookings.totalAmount}) filter (where ${isDelivered}), 0)::text`,
      commissionTotal: sql`coalesce(sum(${commissionSql}) filter (where ${isDelivered}), 0)::text`,
      netPayout: sql`coalesce(sum(${bookings.totalAmount} - ${commissionSql}) filter (where ${isDelivered}), 0)::text`,
      upcomingCount: sql`count(*) filter (where ${isConfirmed})::int`,
      upcomingGross: sql`coalesce(sum(${bookings.totalAmount}) filter (where ${isConfirmed}), 0)::text`,
    })
    .from(bookings)
    .innerJoin(containers, eq(containers.id, bookings.containerId))
    .where(eq(containers.lspId, lspId));

  return {
    summary: { commissionPercent: COMMISSION_PERCENT, ...t },
    items,
  };
};
