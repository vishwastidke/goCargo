import { and, eq } from 'drizzle-orm';
import { db as defaultDb } from '../db/index.js';
import { bookings, transitStatus, users } from '../db/schema.js';
import { BookingStatusEnum, TRANSIT_SOURCE, TransitMileStonesEnum } from '../utils/constants.js';
import { assertDemoMode } from './config.js';
import { MARKET_SHIPPER } from './data/accounts.js';

export async function settleMarketBookings({ db = defaultDb, now = new Date() } = {}) {
  assertDemoMode();

  return db.transaction(async (tx) => {
    const waiting = await tx
      .select({ id: bookings.id })
      .from(bookings)
      .innerJoin(users, eq(users.id, bookings.shipperId))
      .innerJoin(
        transitStatus,
        and(
          eq(transitStatus.bookingId, bookings.id),
          eq(transitStatus.status, TransitMileStonesEnum.DESTUFFED),
        ),
      )
      .where(
        and(
          eq(users.email, MARKET_SHIPPER.email),
          eq(bookings.status, BookingStatusEnum.CONFIRMED),
        ),
      );

    for (const { id } of waiting) {
      await tx
        .insert(transitStatus)
        .values({
          bookingId: id,
          status: TransitMileStonesEnum.DELIVERED,
          source: TRANSIT_SOURCE.SYSTEM,
          occurredAt: now,
        })
        .onConflictDoNothing();
      await tx
        .update(bookings)
        .set({ status: BookingStatusEnum.DELIVERED, deliveredAt: now })
        .where(and(eq(bookings.id, id), eq(bookings.status, BookingStatusEnum.CONFIRMED)));
    }
    return waiting.length;
  });
}
