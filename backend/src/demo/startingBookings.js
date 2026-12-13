import { and, eq, gt, gte, inArray, lt, sql } from 'drizzle-orm';
import { db as defaultDb } from '../db/index.js';
import { containers, bookings, transitStatus } from '../db/schema.js';
import {
  BookingStatusEnum,
  TRANSIT_SOURCE,
  TransitMileStonesEnum as S,
} from '../utils/constants.js';
import { assertDemoMode, STARTING } from './config.js';
import { getDemoIds } from './seedBase.js';
import { DEMO_SHIPPERS } from './data/accounts.js';
import { SHIPPER_PROFILES } from './data/shipperProfiles.js';
import { SERVICE_TEMPLATES, SIZES } from './data/templates.js';
import { buildRow, LOCK_KEY } from './topUpContainers.js';
import { round2, amountText } from './fillContainers.js';
import { makeDeliveryCode } from './handover.js';

const MIN = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;
const KINDS = ['delivered', 'expired', 'awaiting', 'inTransit'];

const floorMinute = (d) => new Date(Math.floor(d.getTime() / MIN) * MIN);
const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
const shuffle = (list, rng) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ---------- pure helpers (unit tested) ----------

// which showcase state is this booking in? null means "not one of the showcase states"
export function classify(row, stepNames, now, keepHours = STARTING.keepHours) {
  const keepMs = keepHours * HOUR;
  if (row.status === BookingStatusEnum.DELIVERED) return 'delivered';
  if (row.status === BookingStatusEnum.EXPIRED) {
    return row.cutoffAt.getTime() > now.getTime() + DAY ? 'expired' : null;
  }
  if (row.status === BookingStatusEnum.CONFIRMED) {
    if (stepNames.size === 0)
      return row.cutoffAt.getTime() > now.getTime() + keepMs ? 'awaiting' : null;
    if (stepNames.has(S.IN_TRANSIT) && !stepNames.has(S.ARRIVED)) {
      return row.arrivalAt.getTime() > now.getTime() + keepMs ? 'inTransit' : null;
    }
  }
  return null;
}

// sort the three sides of each and compare side by side (same idea as your fit check)
export function fits(cargo, c) {
  const a = [cargo.l, cargo.w, cargo.h].sort((x, y) => x - y);
  const b = [c.containerLength, c.containerWidth, c.containerHeight].sort((x, y) => x - y);
  return a.every((v, i) => v <= b[i]);
}

// delivered 5 to 30 days ago, built backwards with the placeholder gaps (360 min after arrival, 60 min after departure)
export function deliveredTimeline(t, now, rng = Math.random) {
  const deliveredAt = floorMinute(new Date(now.getTime() - (5 + rng() * 25) * DAY));
  const destuffedAt = floorMinute(new Date(deliveredAt.getTime() - (1 + rng() * 5) * HOUR));
  const arrivalAt = new Date(destuffedAt.getTime() - 360 * MIN);
  const departureAt = new Date(arrivalAt.getTime() - t.transitDays * DAY);
  const cutoffAt = new Date(departureAt.getTime() - t.cutoffHoursBefore * HOUR);
  const inTransitAt = new Date(departureAt.getTime() + 60 * MIN);
  return { cutoffAt, departureAt, inTransitAt, arrivalAt, destuffedAt, deliveredAt };
}

// left 4 to 16 hours ago, still travelling
export function inTransitTimeline(t, now, rng = Math.random) {
  const departureAt = floorMinute(new Date(now.getTime() - (4 + rng() * 12) * HOUR));
  const cutoffAt = new Date(departureAt.getTime() - t.cutoffHoursBefore * HOUR);
  const arrivalAt = new Date(departureAt.getTime() + t.transitDays * DAY);
  const inTransitAt = new Date(departureAt.getTime() + 60 * MIN);
  return { cutoffAt, departureAt, inTransitAt, arrivalAt };
}

// ---------- database helpers ----------

const templatesFor = (category) => SERVICE_TEMPLATES.filter((t) => t.categories.includes(category));

async function currentCounts(tx, shipperIds, now) {
  const rows = await tx
    .select({
      id: bookings.id,
      shipperId: bookings.shipperId,
      status: bookings.status,
      cutoffAt: containers.cutoffAt,
      arrivalAt: containers.estimatedArrivalAt,
    })
    .from(bookings)
    .innerJoin(containers, eq(containers.id, bookings.containerId))
    .where(inArray(bookings.shipperId, shipperIds));

  const confirmedIds = rows
    .filter((r) => r.status === BookingStatusEnum.CONFIRMED)
    .map((r) => r.id);
  const stepRows = confirmedIds.length
    ? await tx
        .select({ bookingId: transitStatus.bookingId, status: transitStatus.status })
        .from(transitStatus)
        .where(inArray(transitStatus.bookingId, confirmedIds))
    : [];

  const stepsBy = new Map();
  for (const s of stepRows) {
    if (!stepsBy.has(s.bookingId)) stepsBy.set(s.bookingId, new Set());
    stepsBy.get(s.bookingId).add(s.status);
  }

  const counts = new Map(
    shipperIds.map((id) => [id, { delivered: 0, expired: 0, awaiting: 0, inTransit: 0 }]),
  );
  for (const r of rows) {
    const kind = classify(r, stepsBy.get(r.id) ?? new Set(), now);
    if (kind) counts.get(r.shipperId)[kind]++;
  }
  return counts;
}

// same check-and-subtract idea as the real create-hold step
async function takeSpace(tx, containerId, cbm, kg) {
  const rows = await tx
    .update(containers)
    .set({
      availableCbm: sql`round((${containers.availableCbm} - ${cbm})::numeric, 2)`,
      availableWeightKg: sql`round((${containers.availableWeightKg} - ${kg})::numeric, 2)`,
    })
    .where(
      and(
        eq(containers.id, containerId),
        eq(containers.isActive, true),
        gte(containers.availableCbm, cbm),
        gte(containers.availableWeightKg, kg),
      ),
    )
    .returning({ id: containers.id });
  return rows.length === 1;
}

function loadOpenContainers(tx, now) {
  return tx
    .select()
    .from(containers)
    .where(
      and(
        eq(containers.isActive, true),
        gt(containers.cutoffAt, new Date(now.getTime() + 6 * HOUR)),
        lt(containers.cutoffAt, new Date(now.getTime() + 14 * DAY)),
      ),
    )
    .orderBy(containers.departureAt)
    .limit(300);
}

function candidates(list, { category, cargo, now, minAheadMs, maxAheadMs, lspFirst, rng }) {
  const ok = list.filter((c) => {
    const ahead = c.cutoffAt.getTime() - now.getTime();
    return (
      ahead >= minAheadMs &&
      ahead <= maxAheadMs &&
      c.categoriesAllowed?.includes(category) &&
      fits(cargo, c) &&
      cargo.cbm >= c.minCbmRequired
    );
  });
  const mixed = shuffle(ok, rng);
  return lspFirst
    ? [...mixed.filter((c) => c.lspId === lspFirst), ...mixed.filter((c) => c.lspId !== lspFirst)]
    : mixed;
}

function bookingValues({
  container,
  shipperId,
  cargo,
  category,
  consignee,
  status,
  createdAt,
  updatedAt = createdAt,
  extra = {},
}) {
  return {
    containerId: container.id,
    shipperId,
    cargoLength: cargo.l,
    cargoWidth: cargo.w,
    cargoHeight: cargo.h,
    cargoWeightKg: cargo.kg,
    cargoCategory: category,
    instructions: cargo.note ?? null,
    bookedCbm: cargo.cbm,
    ratePerCbm: container.pricePerCbm,
    totalAmount: amountText(cargo.cbm, container.pricePerCbm),
    consigneeName: consignee.name,
    consigneeCompany: consignee.company,
    consigneeEmail: consignee.email,
    status,
    createdAt,
    updatedAt,
    ...extra,
  };
}

async function insertHistoryContainer(tx, t, lspId, tl, cargo) {
  const size = SIZES[t.size];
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
  return container;
}

// steps: [status, time, lspIdIfDoneByLsp?]
async function insertSteps(tx, bookingId, steps) {
  await tx.insert(transitStatus).values(
    steps.map(([status, occurredAt, lspId]) => ({
      bookingId,
      status,
      occurredAt,
      source: lspId ? TRANSIT_SOURCE.LSP : TRANSIT_SOURCE.SYSTEM,
      updatedBy: lspId ?? null,
    })),
  );
}

// ---------- the four creators (each returns true if it made one) ----------

async function createDelivered(tx, { key, byKey, now, rng }) {
  const profile = SHIPPER_PROFILES[key];
  const t = pick(templatesFor(profile.category), rng);
  const lspId = byKey[t.lsp];
  const cargo = pick(profile.cargo, rng);
  const tl = deliveredTimeline(t, now, rng);
  const container = await insertHistoryContainer(tx, t, lspId, tl, cargo);

  const confirmedAt = new Date(tl.cutoffAt.getTime() - 6 * HOUR);
  const createdAt = new Date(confirmedAt.getTime() - 15 * MIN);
  const [booking] = await tx
    .insert(bookings)
    .values(
      bookingValues({
        container,
        shipperId: byKey[key],
        cargo,
        category: profile.category,
        consignee: pick(profile.consignees, rng),
        status: BookingStatusEnum.DELIVERED,
        createdAt,
        updatedAt: tl.deliveredAt,
        extra: { confirmedAt, deliveredAt: tl.deliveredAt, deliveryCode: makeDeliveryCode() },
      }),
    )
    .returning({ id: bookings.id });

  await insertSteps(tx, booking.id, [
    [S.GATE_IN, tl.cutoffAt],
    [S.DISPATCHED, tl.departureAt],
    [S.IN_TRANSIT, tl.inTransitAt],
    [S.ARRIVED, tl.arrivalAt],
    [S.DESTUFFED, tl.destuffedAt],
    [S.DELIVERED, tl.deliveredAt, lspId],
  ]);
  return true;
}

async function createInTransit(tx, { key, byKey, now, rng }) {
  const profile = SHIPPER_PROFILES[key];
  const all = templatesFor(profile.category);
  const sahyadri = all.filter((t) => t.lsp === 'sahyadri');
  const t = pick(sahyadri.length ? sahyadri : all, rng);
  const lspId = byKey[t.lsp];
  const cargo = pick(profile.cargo, rng);
  const tl = inTransitTimeline(t, now, rng);
  const container = await insertHistoryContainer(tx, t, lspId, tl, cargo);

  const confirmedAt = new Date(tl.cutoffAt.getTime() - 6 * HOUR);
  const createdAt = new Date(confirmedAt.getTime() - 15 * MIN);
  const [booking] = await tx
    .insert(bookings)
    .values(
      bookingValues({
        container,
        shipperId: byKey[key],
        cargo,
        category: profile.category,
        consignee: pick(profile.consignees, rng),
        status: BookingStatusEnum.CONFIRMED,
        createdAt,
        updatedAt: tl.inTransitAt,
        extra: { confirmedAt },
      }),
    )
    .returning({ id: bookings.id });

  await insertSteps(tx, booking.id, [
    [S.GATE_IN, tl.cutoffAt],
    [S.DISPATCHED, tl.departureAt],
    [S.IN_TRANSIT, tl.inTransitAt],
  ]);
  return true;
}

async function createAwaiting(tx, { key, byKey, now, rng, getOpen }) {
  const profile = SHIPPER_PROFILES[key];
  const cargo = pick(profile.cargo, rng);
  const list = candidates(await getOpen(), {
    category: profile.category,
    cargo,
    now,
    rng,
    minAheadMs: 6 * HOUR,
    maxAheadMs: 6 * DAY,
    lspFirst: byKey.sahyadri,
  });

  for (const container of list) {
    if (!(await takeSpace(tx, container.id, cargo.cbm, cargo.kg))) continue;
    const createdAt = floorMinute(new Date(now.getTime() - (2 + rng() * 18) * HOUR));
    await tx.insert(bookings).values(
      bookingValues({
        container,
        shipperId: byKey[key],
        cargo,
        category: profile.category,
        consignee: pick(profile.consignees, rng),
        status: BookingStatusEnum.CONFIRMED,
        createdAt,
        updatedAt: new Date(createdAt.getTime() + 10 * MIN),
        extra: { confirmedAt: new Date(createdAt.getTime() + 10 * MIN) },
      }),
    );
    return true;
  }
  return false;
}

async function createExpired(tx, { key, byKey, now, rng, getOpen }) {
  const profile = SHIPPER_PROFILES[key];
  const cargo = pick(profile.cargo, rng);
  const [container] = candidates(await getOpen(), {
    category: profile.category,
    cargo,
    now,
    rng,
    minAheadMs: 2 * DAY,
    maxAheadMs: 14 * DAY,
  });
  if (!container) return false;

  const createdAt = floorMinute(new Date(now.getTime() - (1 + rng() * 2) * DAY));
  const holdExpiresAt = new Date(createdAt.getTime() + 15 * MIN);
  await tx.insert(bookings).values(
    bookingValues({
      container,
      shipperId: byKey[key],
      cargo,
      category: profile.category,
      consignee: pick(profile.consignees, rng),
      status: BookingStatusEnum.EXPIRED,
      createdAt,
      updatedAt: holdExpiresAt,
      extra: { holdExpiresAt },
    }),
  );
  return true; // no capacity change, expired bookings hold no space
}

const CREATORS = {
  delivered: createDelivered,
  expired: createExpired,
  awaiting: createAwaiting,
  inTransit: createInTransit,
};

// ---------- the job ----------

export async function ensureStartingBookings({
  db = defaultDb,
  now = new Date(),
  rng = Math.random,
} = {}) {
  assertDemoMode();

  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${LOCK_KEY})`);

    const { byKey } = await getDemoIds(tx);
    const keys = DEMO_SHIPPERS.map((s) => s.key);
    const ids = keys.map((k) => byKey[k]);
    if (ids.some((id) => !id) || !byKey.sahyadri)
      throw new Error('Demo accounts are missing. Run seedBase first.');

    const counts = await currentCounts(tx, ids, now);
    const created = { delivered: 0, expired: 0, awaiting: 0, inTransit: 0, skipped: 0 };

    let open;
    const getOpen = async () => (open ??= await loadOpenContainers(tx, now));

    for (const key of keys) {
      const have = counts.get(byKey[key]);
      const want = {
        delivered: STARTING.deliveredPerShipper,
        expired: STARTING.expiredPerShipper,
        awaiting: STARTING.awaiting.shippers.includes(key) ? STARTING.awaiting.each : 0,
        inTransit: STARTING.inTransit.shippers.includes(key) ? STARTING.inTransit.each : 0,
      };
      for (const kind of KINDS) {
        for (let i = have[kind]; i < want[kind]; i++) {
          const made = await CREATORS[kind](tx, { key, byKey, now, rng, getOpen });
          created[made ? kind : 'skipped']++;
        }
      }
    }
    return created;
  });
}
