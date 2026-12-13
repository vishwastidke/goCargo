import { expect } from 'vitest';
import { db } from '../../src/db/index.js';
import { containers, bookings } from '../../src/db/schema.js';
import { BookingStatusEnum } from '../../src/utils/constants.js';
import { round2 } from '../../src/demo/fillContainers.js';

const COUNTED = [BookingStatusEnum.HELD, BookingStatusEnum.CONFIRMED, BookingStatusEnum.DELIVERED];

export async function assertInvariant() {
  const cs = await db.select().from(containers);
  const bs = await db.select().from(bookings);
  for (const c of cs) {
    const mine = bs.filter((b) => b.containerId === c.id && COUNTED.includes(b.status));
    expect(round2(c.totalCbm - mine.reduce((s, b) => s + b.bookedCbm, 0))).toBe(
      round2(c.availableCbm),
    );
    expect(round2(c.totalWeightKg - mine.reduce((s, b) => s + b.cargoWeightKg, 0))).toBe(
      round2(c.availableWeightKg),
    );
  }
}
