import { randomInt } from 'crypto';
import { and, count, eq, inArray, sql } from 'drizzle-orm';
import { db as defaultDb } from '../db/index.js';
import { containers, bookings, transitStatus } from '../db/schema.js';
import { BookingStatusEnum, TRANSIT_SOURCE, TransitMileStonesEnum } from '../utils/constants.js';
import { assertDemoMode, HANDOVER } from './config.js';
import { getDemoIds } from './seedBase.js';
import { SERVICE_TEMPLATES, SIZES } from './data/templates.js';
import { buildRow, LOCK_KEY } from './topUpContainers.js';
import { round2, amountText } from './fillContainers.js';

const MIN = 60_000;
const HOUR = 3_600_000;

const CARGO = [
  { l: 2.4, w: 1.2, h: 2.0, cbm: 5.76, kg: 1800 },
  { l: 3.0, w: 1.5, h: 1.8, cbm: 8.1, kg: 2600 },
  { l: 1.8, w: 1.2, h: 1.5, cbm: 3.24, kg: 900 },
];

const CONSIGNEES = [
  {
    name: 'Ahmed Al Mansoori',
    company: 'Gulf Star Trading LLC',
    email: 'ahmed@gulfstar.example.com',
  },
  { name: 'Sara Haddad', company: 'Levant Wholesale Co', email: 'sara@levant.example.com' },
  { name: 'Lukas Weber', company: 'Weber Handels GmbH', email: 'lukas@weber.example.com' },
];

const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
const floorMinute = (d) => new Date(Math.floor(d.getTime() / MIN) * MIN);

export function historyTimeline(now, rng = Math.random) {
  const destuffedAt = floorMinute(new Date(now.getTime() - (1 + rng() * 3) * HOUR));
  const arrivalAt = new Date(destuffedAt.getTime() - 360 * MIN);
  const departureAt = new Date(arrivalAt.getTime() - 18 * HOUR);
  const cutoffAt = new Date(departureAt.getTime() - 24 * HOUR);
  const inTransitAt = new Date(departureAt.getTime() + 60 * MIN);
  return { cutoffAt, departureAt, inTransitAt, arrivalAt, destuffedAt };
}

export const makeDeliveryCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

export async function ensureReadyForHandover({
  db = defaultDb,
  now = new Date(),
  rng = Math.random,
} = {}) {
  assertDemoMode();

  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${LOCK_KEY})`);

    const { byKey } = await getDemoIds(tx);
    const lspId = byKey.sahyadri;
    const owners = HANDOVER.shippers.map((k) => byKey[k]);
    if (!lspId || owners.some((id) => !id))
      throw new Error('Demo accounts are missing. Run seedBase first.');

    const rows = await tx
      .select({ shipperId: bookings.shipperId, n: count() })
      .from(bookings)
      .innerJoin(containers, eq(containers.id, bookings.containerId))
      .innerJoin(
        transitStatus,
        and(
          eq(transitStatus.bookingId, bookings.id),
          eq(transitStatus.status, TransitMileStonesEnum.DESTUFFED),
        ),
      )
      .where(
        and(
          eq(bookings.status, BookingStatusEnum.CONFIRMED),
          eq(containers.lspId, lspId),
          inArray(bookings.shipperId, owners),
        ),
      )
      .groupBy(bookings.shipperId);

    const waiting = new Map(owners.map((id) => [id, 0]));
    for (const r of rows) waiting.set(r.shipperId, Number(r.n));
    const total = [...waiting.values()].reduce((a, b) => a + b, 0);
    const missing = HANDOVER.count - total;
    if (missing <= 0) return { created: 0 };

    const templates = SERVICE_TEMPLATES.filter((t) => t.lsp === 'sahyadri');

    for (let i = 0; i < missing; i++) {
      const [shipperId] = [...waiting.entries()].sort((a, b) => a[1] - b[1])[0];
      waiting.set(shipperId, waiting.get(shipperId) + 1);

      const t = pick(templates, rng);
      const size = SIZES[t.size];
      const cargo = pick(CARGO, rng);
      const consignee = pick(CONSIGNEES, rng);
      const tl = historyTimeline(now, rng);

      const [container] = await tx
        .insert(containers)
        .values({
          ...buildRow(t, lspId, {
            departureAt: tl.departureAt,
            cutoffAt: tl.cutoffAt,
            estimatedArrivalAt: tl.arrivalAt,
          }),
          availableCbm: round2(size.totalCbm - cargo.cbm),
          availableWeightKg: round2(size.totalWeightKg - cargo.kg),
        })
        .returning();

      const confirmedAt = new Date(tl.cutoffAt.getTime() - 3 * HOUR);
      const [booking] = await tx
        .insert(bookings)
        .values({
          containerId: container.id,
          shipperId,
          cargoLength: cargo.l,
          cargoWidth: cargo.w,
          cargoHeight: cargo.h,
          cargoWeightKg: cargo.kg,
          cargoCategory: pick(t.categories, rng),
          instructions: 'Handle with care. Keep dry.',
          bookedCbm: cargo.cbm,
          ratePerCbm: t.rate,
          totalAmount: amountText(cargo.cbm, t.rate),
          consigneeName: consignee.name,
          consigneeCompany: consignee.company,
          consigneeEmail: consignee.email,
          status: BookingStatusEnum.CONFIRMED,
          confirmedAt,
          createdAt: new Date(confirmedAt.getTime() - 15 * MIN),
          deliveryCode: makeDeliveryCode(),
        })
        .returning();

      const S = TransitMileStonesEnum;
      const steps = [
        [S.GATE_IN, tl.cutoffAt],
        [S.DISPATCHED, tl.departureAt],
        [S.IN_TRANSIT, tl.inTransitAt],
        [S.ARRIVED, tl.arrivalAt],
        [S.DESTUFFED, tl.destuffedAt],
      ];
      await tx.insert(transitStatus).values(
        steps.map(([status, occurredAt]) => ({
          bookingId: booking.id,
          status,
          source: TRANSIT_SOURCE.SYSTEM,
          occurredAt,
        })),
      );
    }
    return { created: missing };
  });
}
