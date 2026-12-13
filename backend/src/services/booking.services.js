import { and, eq, gt, sql, asc, or, desc, isNull, lte } from 'drizzle-orm';
import { db } from '../db/index.js';
import { containers, lspProfile, bookings, shipperProfile, transitStatus } from '../db/schema.js';
import { ApiError } from '../utils/api-error.js';
import {
  BookingStatusEnum,
  UserStatusEnum,
  BOOKING_CLOSES_BEFORE_CUTOFF_MIN,
  calcCbm,
  TRANSIT_STATUS,
  UserRolesEnum,
  TRANSIT_SOURCE,
} from '../utils/constants.js';
import { cargoFits } from '../utils/fit.js';
import { BOOKING_CONFIG } from '../utils/bookingConfig.js';
import { calcAmount } from '../utils/money.js';
import { addHoldTimer } from '../jobs/holdQueue.js';
import crypto from 'node:crypto';
import { CODE_MAX_ATTEMPTS, CODE_LOCK_MINUTES } from '../utils/bookingConfig.js';
import { getLatestStatusMap, getNextStep } from './transit.services.js';
import { emitBookingUpdated } from '../../socket/emmiter.js';

// Returns { bookable, reason, windowClosesAt }.
export function getBookability(c, now = new Date()) {
  const windowClosesAt = new Date(c.cutoffAt.getTime() - BOOKING_CLOSES_BEFORE_CUTOFF_MIN * 60_000);
  let reason = null;
  if (!c.isActive || c.lspApprovalStatus !== UserStatusEnum.APPROVED) {
    reason = 'CONTAINER_NOT_AVAILABLE';
  } else if (now >= c.cutoffAt) {
    reason = 'CUTOFF_PASSED';
  } else if (now >= windowClosesAt) {
    reason = 'BOOKING_WINDOW_CLOSED';
  } else if (c.availableCbm <= 0 || c.availableCbm < (c.minCbmRequired ?? 0)) {
    reason = 'NOT_ENOUGH_SPACE';
  }

  return { bookable: reason === null, reason, windowClosesAt };
}

export async function getContainerForBooking(user, containerId) {
  if (user.role !== 'SHIPPER') throw new ApiError(404, 'Container not found');

  const now = new Date();

  const [containerRows, holdRows] = await Promise.all([
    db
      .select({
        id: containers.id,
        originTerminal: containers.originTerminal,
        destinationTerminal: containers.destinationTerminal,
        containerType: containers.containerType,
        departureAt: containers.departureAt,
        cutoffAt: containers.cutoffAt,
        estimatedArrivalAt: containers.estimatedArrivalAt,
        containerLength: containers.containerLength,
        containerWidth: containers.containerWidth,
        containerHeight: containers.containerHeight,
        totalCbm: containers.totalCbm,
        availableCbm: containers.availableCbm,
        availableWeightKg: containers.availableWeightKg,
        minCbmRequired: containers.minCbmRequired,
        pricePerCbm: containers.pricePerCbm,
        categoriesAllowed: containers.categoriesAllowed,
        isActive: containers.isActive,
        lspCompanyName: lspProfile.companyName,
        lspApprovalStatus: lspProfile.approvalStatus,
      })
      .from(containers)
      .innerJoin(lspProfile, eq(containers.lspId, lspProfile.userId))
      .where(eq(containers.id, containerId))
      .limit(1),

    // this shipper's own live hold on this container, if any
    db
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        and(
          eq(bookings.shipperId, user.id),
          eq(bookings.containerId, containerId),
          eq(bookings.status, BookingStatusEnum.HELD),
          gt(bookings.holdExpiresAt, now),
        ),
      )
      .limit(1),
  ]);

  const row = containerRows[0];
  if (!row) throw new ApiError(404, 'Container not found');

  const { bookable, reason, windowClosesAt } = getBookability(row, now);

  // don't send internal fields to the browser
  const { lspApprovalStatus, ...container } = row;

  return {
    container,
    bookable,
    reason,
    windowClosesAt,
    myActiveHold: holdRows[0]?.id ?? null,
    serverTime: now,
  };
}

export const EXPIRE_MODE = { TIMER: 'timer', RELEASE: 'release' };

export async function expireHold(bookingId, { mode = EXPIRE_MODE.TIMER, tx } = {}) {
  if (!Object.values(EXPIRE_MODE).includes(mode)) {
    throw new Error(`Unknown expire mode: ${mode}`);
  }

  const work = async (t) => {
    const conditions = [
      eq(bookings.id, bookingId),
      eq(bookings.status, BookingStatusEnum.HELD), // the guard
    ];
    if (mode === EXPIRE_MODE.TIMER) {
      conditions.push(sql`${bookings.holdExpiresAt} <= now()`); // database clock
    }

    const [expired] = await t
      .update(bookings)
      .set({ status: BookingStatusEnum.EXPIRED })
      .where(and(...conditions))
      .returning({
        containerId: bookings.containerId,
        bookedCbm: bookings.bookedCbm,
        weightKg: bookings.cargoWeightKg,
      });

    if (!expired) return { expired: false };

    await t
      .update(containers)
      .set({
        availableCbm: sql`ROUND(LEAST(${containers.availableCbm} + ${expired.bookedCbm}, ${containers.totalCbm})::numeric, 2)`,
        availableWeightKg: sql`LEAST(${containers.availableWeightKg} + ${expired.weightKg}, ${containers.totalWeightKg})`,
      })
      .where(eq(containers.id, expired.containerId));

    return { expired: true };
  };

  const result = tx ? await work(tx) : await db.transaction(work);
  if (!tx && result.expired) emitBookingUpdated(bookingId);
  return result;
}

export async function expireIfOverdue(booking, { tx } = {}) {
  if (
    booking.status !== BookingStatusEnum.HELD ||
    !booking.holdExpiresAt ||
    new Date(booking.holdExpiresAt) > new Date() // quick pre-check, saves a database call
  ) {
    return booking.status;
  }

  // The database still has the final say.
  const { expired } = await expireHold(booking.id, {
    mode: EXPIRE_MODE.TIMER,
    tx,
  });
  if (expired) return BookingStatusEnum.EXPIRED;

  // Someone else moved it first (paid or expired). Read the real status.
  const [fresh] = await (tx ?? db)
    .select({ status: bookings.status })
    .from(bookings)
    .where(eq(bookings.id, booking.id))
    .limit(1);

  return fresh?.status ?? booking.status;
}

export async function runPreChecks(containerId, cargo, cbm) {
  const [container] = await db.select().from(containers).where(eq(containers.id, containerId));

  // Missing and inactive look the same to the shipper.
  if (!container || !container.isActive) {
    throw new ApiError(409, 'CONTAINER_NOT_AVAILABLE');
  }

  const now = new Date();
  if (now >= container.cutoffAt) {
    throw new ApiError(409, 'CUTOFF_PASSED');
  }

  const closesAt = getBookability(container, now); // cut-off minus 15 min
  if (now >= closesAt) {
    throw new ApiError(409, 'BOOKING_WINDOW_CLOSED', {
      closedAt: closesAt,
      cutoffAt: container.cutoffAt,
    });
  }

  if (!container.categoriesAllowed?.includes(cargo.category)) {
    throw new ApiError(422, 'CATEGORY_NOT_ALLOWED', { category: cargo.category });
  }

  if (!cargoFits(cargo, container)) {
    throw new ApiError(422, 'CARGO_TOO_LARGE');
  }

  if (container.minCbmRequired != null && cbm < container.minCbmRequired) {
    throw new ApiError(422, 'BELOW_MIN_CBM', { minCbm: container.minCbmRequired });
  }
}

export async function lockAndSweep(tx, shipperId, containerId) {
  const [shipper] = await tx
    .select({ id: shipperProfile.userId })
    .from(shipperProfile)
    .where(eq(shipperProfile.userId, shipperId))
    .for('update');

  if (!shipper) throw new ApiError(404, 'NOT_FOUND');

  const overdue = await tx
    .select({ id: bookings.id })
    .from(bookings)
    .where(
      and(
        eq(bookings.status, BookingStatusEnum.HELD),
        sql`${bookings.holdExpiresAt} <= now()`, // database clock
        or(eq(bookings.containerId, containerId), eq(bookings.shipperId, shipperId)),
      ),
    )
    .orderBy(asc(bookings.id)); // same order for everyone, so no deadlocks

  const expiredIds = [];
  for (const b of overdue) {
    const r = await expireHold(b.id, { mode: EXPIRE_MODE.TIMER, tx });
    if (r.expired) expiredIds.push(b.id);
  }
  return expiredIds;
}

export async function checkLimits(tx, shipperId, containerId) {
  // After the sweep, every HELD booking is a live one.
  const active = await tx
    .select({ id: bookings.id, containerId: bookings.containerId })
    .from(bookings)
    .where(and(eq(bookings.shipperId, shipperId), eq(bookings.status, BookingStatusEnum.HELD)));

  const sameContainer = active.find((b) => b.containerId === containerId);
  if (sameContainer) {
    throw new ApiError(409, 'ALREADY_HOLDING', { bookingId: sameContainer.id });
  }

  if (active.length >= BOOKING_CONFIG.MAX_ACTIVE_HOLDS) {
    throw new ApiError(429, 'HOLD_LIMIT_REACHED', { limit: BOOKING_CONFIG.MAX_ACTIVE_HOLDS });
  }
}

export async function subtractSpace(tx, { containerId, cbm, weightKg }) {
  const closeMin = BOOKING_CONFIG.BOOKING_CLOSES_BEFORE_CUTOFF_MIN;

  const [updated] = await tx
    .update(containers)
    .set({
      availableCbm: sql`ROUND((${containers.availableCbm} - ${cbm})::numeric, 2)`,
      availableWeightKg: sql`${containers.availableWeightKg} - ${weightKg}`,
    })
    .where(
      sql`${containers.id} = ${containerId}
        AND ${containers.isActive} = true
        AND now() < ${containers.cutoffAt} - make_interval(mins => ${closeMin})
        AND ${containers.availableCbm} >= ${cbm}
        AND ${containers.availableWeightKg} >= ${weightKg}`,
    )
    .returning({ ratePerCbm: containers.pricePerCbm });

  if (updated) return { ratePerCbm: updated.ratePerCbm }; // string, money stays text

  const [row] = await tx
    .select({ c: containers, dbNow: sql`now()` })
    .from(containers)
    .where(eq(containers.id, containerId));

  if (!row || !row.c.isActive) throw new ApiError(409, 'CONTAINER_NOT_AVAILABLE');

  const now = new Date(row.dbNow);
  const c = row.c;
  const closesAt = new Date(c.cutoffAt.getTime() - closeMin * 60_000);

  if (now >= c.cutoffAt) throw new ApiError(409, 'CUTOFF_PASSED');
  if (now >= closesAt) {
    throw new ApiError(409, 'BOOKING_WINDOW_CLOSED', { closedAt: closesAt, cutoffAt: c.cutoffAt });
  }
  if (c.availableCbm < cbm) {
    throw new ApiError(409, 'NOT_ENOUGH_SPACE', { availableCbm: c.availableCbm });
  }
  if (c.availableWeightKg < weightKg) {
    throw new ApiError(409, 'NOT_ENOUGH_WEIGHT', { availableWeightKg: c.availableWeightKg });
  }

  // Everything looks fine now, so the state changed between the two statements. Ask to retry.
  throw new ApiError(409, 'CONTAINER_NOT_AVAILABLE');
}

const isUniqueViolation = (err) => (err?.code ?? err?.cause?.code) === '23505';

export async function saveBooking(
  tx,
  { shipperId, containerId, cargo, consignee, cbm, ratePerCbm },
) {
  const totalAmount = calcAmount(cbm, ratePerCbm); // string like "1250.00", never plain float math

  try {
    const [booking] = await tx
      .insert(bookings)
      .values({
        containerId,
        shipperId,
        cargoLength: cargo.length,
        cargoWidth: cargo.width,
        cargoHeight: cargo.height,
        cargoWeightKg: cargo.weightKg,
        cargoCategory: cargo.category,
        instructions: cargo.instructions ?? null,
        bookedCbm: cbm,
        ratePerCbm,
        totalAmount,
        consigneeName: consignee.name,
        consigneeCompany: consignee.company || null,
        consigneeEmail: consignee.email,
        consigneePhone: consignee.phone || null,
        status: BookingStatusEnum.HELD,
        // database clock, not Node's
        holdExpiresAt: sql`now() + make_interval(mins => ${BOOKING_CONFIG.HOLD_MINUTES})`,
      })
      .returning({
        id: bookings.id,
        holdExpiresAt: bookings.holdExpiresAt,
        secondsRemaining: sql`FLOOR(EXTRACT(EPOCH FROM (${bookings.holdExpiresAt} - now())))::int`,
      });

    return booking;
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError(409, 'ALREADY_HOLDING');
    }
    throw err;
  }
}

export async function createHold(shipperId, rawInput) {
  const { containerId, cargo, consignee } = rawInput;
  const cbm = calcCbm(cargo.length, cargo.width, cargo.height);

  await runPreChecks(containerId, cargo, cbm);

  let expiredIds = [];

  const result = await db.transaction(async (tx) => {
    expiredIds = await lockAndSweep(tx, shipperId, containerId);
    await checkLimits(tx, shipperId, containerId);

    const { ratePerCbm } = await subtractSpace(tx, {
      containerId,
      cbm,
      weightKg: cargo.weightKg,
    });

    const booking = await saveBooking(tx, {
      shipperId,
      containerId,
      cargo,
      consignee,
      cbm,
      ratePerCbm,
    });

    try {
      await addHoldTimer(booking.id, 0, booking.holdExpiresAt);
    } catch (err) {
      console.error('Could not add hold timer:', err.message);
      throw new ApiError(503, 'SERVICE_UNAVAILABLE');
    }

    return {
      bookingId: booking.id,
      holdExpiresAt: booking.holdExpiresAt,
      secondsRemaining: booking.secondsRemaining,
    };
  });

  // Only reached if the transaction committed
  expiredIds.forEach((id) => emitBookingUpdated(id));

  return result;
}

export async function releaseHold(shipperId, bookingId) {
  const [booking] = await db
    .select({ id: bookings.id, status: bookings.status })
    .from(bookings)
    .where(and(eq(bookings.id, bookingId), eq(bookings.shipperId, shipperId)));

  if (!booking) throw new ApiError(404, 'NOT_FOUND');

  const { expired } = await expireHold(bookingId, { mode: EXPIRE_MODE.RELEASE });
  if (expired) return { status: BookingStatusEnum.EXPIRED };

  const [latest] = await db
    .select({ status: bookings.status })
    .from(bookings)
    .where(eq(bookings.id, bookingId));

  if (latest.status === BookingStatusEnum.EXPIRED) {
    return { status: BookingStatusEnum.EXPIRED }; // already expired or released: success
  }

  throw new ApiError(409, 'INVALID_STATE');
}

const BATCH_SIZE = 200;

export async function expireOverdueHolds() {
  let total = 0;

  while (true) {
    const overdue = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        and(eq(bookings.status, BookingStatusEnum.HELD), sql`${bookings.holdExpiresAt} <= now()`),
      )
      .orderBy(asc(bookings.id))
      .limit(BATCH_SIZE);

    if (overdue.length === 0) break;

    let expiredInThisRound = 0;
    for (const b of overdue) {
      try {
        const { expired } = await expireHold(b.id, { mode: EXPIRE_MODE.TIMER });
        if (expired) expiredInThisRound++;
      } catch (err) {
        console.error(`Startup: could not expire ${b.id}:`, err.message);
      }
    }

    total += expiredInThisRound;
    if (expiredInThisRound === 0) break; // everything left is failing, don't loop forever
  }

  return total;
}

export async function ensureHoldTimers() {
  let lastId = null;
  let count = 0;

  while (true) {
    const conditions = [eq(bookings.status, BookingStatusEnum.HELD)];
    if (lastId) conditions.push(gt(bookings.id, lastId));

    const batch = await db
      .select({
        id: bookings.id,
        holdExpiresAt: bookings.holdExpiresAt,
        holdExtendedAt: bookings.holdExtendedAt,
      })
      .from(bookings)
      .where(and(...conditions))
      .orderBy(asc(bookings.id))
      // .orderBy(asc(bookings.holdExpiresAt))
      .limit(BATCH_SIZE);

    if (batch.length === 0) break;

    for (const b of batch) {
      // 0 = original alarm. 1 = extended alarm (only matters once Extend exists).
      await addHoldTimer(b.id, b.holdExtendedAt ? 1 : 0, b.holdExpiresAt);
      count++;
    }
    lastId = batch[batch.length - 1].id;
  }

  console.log(`Startup: ensured timers for ${count} live hold(s)`);
}

// Retry in the background, with a growing wait, until Redis answers.
export async function ensureHoldTimersWithRetry() {
  let attempt = 0;

  const run = async () => {
    try {
      await ensureHoldTimers();
    } catch (err) {
      if (err.message === 'QUEUE_NOT_RUNNING') return;
      attempt++;
      const waitMs = Math.min(1000 * 2 ** attempt, 30_000); // 2s, 4s, 8s ... max 30s
      console.error(
        `!!! REDIS UNREACHABLE: hold timers not rebuilt (attempt ${attempt}). ` +
          `Create-hold is unavailable until this succeeds. Retrying in ${waitMs / 1000}s. ${err.message}`,
      );
      setTimeout(run, waitMs);
    }
  };

  run(); // not awaited on purpose
}

function scopeFor(user) {
  if (user.role === 'SHIPPER') return eq(bookings.shipperId, user.id);
  if (user.role === 'LSP') return eq(containers.lspId, user.id);
  return undefined; // ADMIN
}

async function readBookingRow(user, bookingId) {
  const [row] = await db
    .select({
      id: bookings.id,
      status: bookings.status,
      cargoLength: bookings.cargoLength,
      cargoWidth: bookings.cargoWidth,
      cargoHeight: bookings.cargoHeight,
      cargoWeightKg: bookings.cargoWeightKg,
      cargoCategory: bookings.cargoCategory,
      instructions: bookings.instructions,
      bookedCbm: bookings.bookedCbm,
      ratePerCbm: bookings.ratePerCbm,
      totalAmount: bookings.totalAmount,
      consigneeName: bookings.consigneeName,
      consigneeCompany: bookings.consigneeCompany,
      consigneeEmail: bookings.consigneeEmail,
      consigneePhone: bookings.consigneePhone,
      holdExpiresAt: bookings.holdExpiresAt,
      holdExtendedAt: bookings.holdExtendedAt,
      confirmedAt: bookings.confirmedAt,
      deliveredAt: bookings.deliveredAt,
      createdAt: bookings.createdAt,

      container: {
        id: containers.id,
        originTerminal: containers.originTerminal,
        destinationTerminal: containers.destinationTerminal,
        containerType: containers.containerType,
        departureAt: containers.departureAt,
        cutoffAt: containers.cutoffAt,
        estimatedArrivalAt: containers.estimatedArrivalAt,
        lspCompanyName: lspProfile.companyName,
      },
      shipperCompanyName: shipperProfile.companyName,
      shipperId: bookings.shipperId,
      deliveryLockedUntil: bookings.deliveryLockedUntil,
      // Database clock, never Node's:
      isOverdue: sql`${bookings.holdExpiresAt} <= now()`,
      secondsRemaining: sql`FLOOR(EXTRACT(EPOCH FROM (${bookings.holdExpiresAt} - now())))::int`,

      // The code is only even read from the database for the owning shipper.
      ...(user.role === 'SHIPPER' ? { deliveryCode: bookings.deliveryCode } : {}),
    })
    .from(bookings)
    .innerJoin(containers, eq(bookings.containerId, containers.id))
    .innerJoin(lspProfile, eq(containers.lspId, lspProfile.userId))
    .innerJoin(shipperProfile, eq(bookings.shipperId, shipperProfile.userId))
    .where(and(eq(bookings.id, bookingId), scopeFor(user)));

  return row;
}

export function shapeBookingForViewer(booking, steps, viewer) {
  // Pull the private fields out first so they can never be spread into the response
  const { deliveryCode, deliveryCodeAttempts, deliveryLockedUntil, ...safe } = booking;
  const reachedDestuffed = steps.some((s) => s.status === TRANSIT_STATUS.DESTUFFED);
  const isOwnerShipper = viewer.role === UserRolesEnum.SHIPPER && booking.shipperId === viewer.id;
  const stillLocked = deliveryLockedUntil && deliveryLockedUntil > new Date();

  return {
    ...safe,
    // Shipper only, and only from DESTUFFED. LSP and admin always get null.
    deliveryCode: isOwnerShipper && reachedDestuffed ? deliveryCode : null,
    // LSP only, so the code box can show "locked until"
    codeLockedUntil: viewer.role === UserRolesEnum.LSP && stillLocked ? deliveryLockedUntil : null,
  };
}

export async function getBooking(user, bookingId) {
  let row = await readBookingRow(user, bookingId);
  if (!row) throw new ApiError(404, 'NOT_FOUND');

  if (row.status === BookingStatusEnum.HELD && row.isOverdue) {
    await expireHold(bookingId, { mode: EXPIRE_MODE.TIMER });
    row = await readBookingRow(user, bookingId);
  }

  const transit = await db
    .select({
      status: transitStatus.status,
      source: transitStatus.source,
      occurredAt: transitStatus.occurredAt,
    })
    .from(transitStatus)
    .where(eq(transitStatus.bookingId, bookingId))
    .orderBy(asc(transitStatus.occurredAt), asc(transitStatus.id));

  const { isOverdue, secondsRemaining, ...booking } = row;

  return {
    booking: shapeBookingForViewer(booking, transit, user), // viewer = { id, role }
    //container: booking.container,
    transitSteps: transit,
    // Only meaningful while HELD. Never negative.
    secondsRemaining:
      booking.status === BookingStatusEnum.HELD ? Math.max(0, secondsRemaining) : null,
  };
}

const LIST_LIMIT = 500; // safety cap, since paging happens in the browser

export async function listBookings(user) {
  // Sweep the caller's own overdue holds first (bounded, usually 0 to 3 rows).
  const overdue = await db
    .select({ id: bookings.id })
    .from(bookings)
    .innerJoin(containers, eq(bookings.containerId, containers.id))
    .where(
      and(
        eq(bookings.status, BookingStatusEnum.HELD),
        sql`${bookings.holdExpiresAt} <= now()`,
        scopeFor(user),
      ),
    )
    .orderBy(asc(bookings.id))
    .limit(50);

  for (const b of overdue) {
    await expireHold(b.id, { mode: EXPIRE_MODE.TIMER });
  }

  const rows = await db
    .select({
      id: bookings.id,
      status: bookings.status,
      bookedCbm: bookings.bookedCbm,
      totalAmount: bookings.totalAmount,
      holdExpiresAt: bookings.holdExpiresAt,
      createdAt: bookings.createdAt,
      originTerminal: containers.originTerminal,
      destinationTerminal: containers.destinationTerminal,
      cutoffAt: containers.cutoffAt,
      departureAt: containers.departureAt,
      lspCompanyName: lspProfile.companyName,
      shipperCompanyName: shipperProfile.companyName,
      container: containers,
      latestTransit: sql`(
        SELECT ts.status FROM transit_status ts
        WHERE ts.booking_id = ${bookings.id}
        ORDER BY ts.occurred_at DESC LIMIT 1
      )`,
    })
    .from(bookings)
    .innerJoin(containers, eq(bookings.containerId, containers.id))
    .innerJoin(lspProfile, eq(containers.lspId, lspProfile.userId))
    .innerJoin(shipperProfile, eq(bookings.shipperId, shipperProfile.userId))
    .where(scopeFor(user))
    .orderBy(desc(bookings.createdAt))
    .limit(LIST_LIMIT);

  const latestMap = await getLatestStatusMap(rows.map((r) => r.id));

  return rows.map((r) => {
    const latestStatus = latestMap.get(r.id) ?? null;
    const confirmed = r.status === BookingStatusEnum.CONFIRMED;

    return {
      ...r,
      latestTransitStatus: latestStatus,
      nextStep:
        user.role === UserRolesEnum.LSP && confirmed
          ? getNextStep(r.container, latestStatus)
          : null,
    };
  });
}

export const payBooking = async ({ bookingId, shipperId }) => {
  const [booking] = await db
    .select()
    .from(bookings)
    .where(and(eq(bookings.id, bookingId), eq(bookings.shipperId, shipperId)));

  if (!booking) throw new ApiError(404, 'Booking not found', 'NOT_FOUND');

  // Already paid: success (double-click safe)
  if (booking.status === BookingStatusEnum.CONFIRMED) return booking;

  if (booking.status === BookingStatusEnum.EXPIRED) {
    throw new ApiError(409, 'Your hold has ended.', 'HOLD_EXPIRED');
  }
  if (booking.status !== BookingStatusEnum.HELD) {
    throw new ApiError(
      409,
      "This action isn't available for the booking's current status.",
      'INVALID_STATE',
    );
  }

  //The one guarded update: only if still HELD and time not up
  const [updated] = await db
    .update(bookings)
    .set({
      status: BookingStatusEnum.CONFIRMED,
      confirmedAt: sql`now()`,
    })
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.status, BookingStatusEnum.HELD),
        gt(bookings.holdExpiresAt, sql`now()`),
      ),
    )
    .returning();

  if (updated) {
    emitBookingUpdated(bookingId);
    return updated;
  }

  //Nothing updated: someone else won (a second Pay click, or expiry)
  const [fresh] = await db.select().from(bookings).where(eq(bookings.id, bookingId));

  if (fresh?.status === BookingStatusEnum.CONFIRMED) return fresh;

  // Hold really ran out: clean it up (gives the space back), then refuse
  await expireHold(bookingId, { mode: EXPIRE_MODE.TIMER }); // shared expire routine
  throw new ApiError(409, 'Your hold has ended.', 'HOLD_EXPIRED');
};

function codesMatch(entered, actual) {
  const a = Buffer.from(String(entered).trim());
  const b = Buffer.from(String(actual));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function confirmDelivery({ bookingId, lspUserId, code }) {
  const [row] = await db
    .select({ booking: bookings })
    .from(bookings)
    .innerJoin(containers, eq(bookings.containerId, containers.id))
    .where(and(eq(bookings.id, bookingId), eq(containers.lspId, lspUserId)));

  if (!row) throw new ApiError(404, 'Booking not found');
  const { booking } = row;

  if (booking.status === BookingStatusEnum.DELIVERED) {
    throw new ApiError(
      409,
      "This action isn't available for the booking's current status.",
      'INVALID_STATE',
    );
  }

  // Cargo must have reached DESTUFFED
  const [destuffed] = await db
    .select({ id: transitStatus.id })
    .from(transitStatus)
    .where(
      and(
        eq(transitStatus.bookingId, bookingId),
        eq(transitStatus.status, TRANSIT_STATUS.DESTUFFED),
      ),
    );
  if (booking.status !== BookingStatusEnum.CONFIRMED || !destuffed) {
    throw new ApiError(409, 'The cargo is not ready for handover yet.', 'CODE_NOT_READY');
  }

  const now = new Date();

  //Already locked
  if (booking.deliveryLockedUntil && booking.deliveryLockedUntil > now) {
    throw new ApiError(
      429,
      'Too many wrong tries.',
      { unlockAt: booking.deliveryLockedUntil },
      '',
      'CODE_LOCKED',
    );
  }

  // Count the attempt FIRST, in one database step, then compare.
  // Parallel guesses each get counted, so they cannot get around the limit.
  const nowIso = now.toISOString();
  const lockIso = new Date(now.getTime() + CODE_LOCK_MINUTES * 60 * 1000).toISOString();

  // If an old lock has run out, counting starts again from 1
  const lockRanOut = sql`(${bookings.deliveryLockedUntil} IS NOT NULL AND ${bookings.deliveryLockedUntil} <= ${nowIso}::timestamptz)`;
  const nextAttempts = sql`(CASE WHEN ${lockRanOut} THEN 1 ELSE ${bookings.deliveryCodeAttempts} + 1 END)`;

  const [counted] = await db
    .update(bookings)
    .set({
      deliveryCodeAttempts: nextAttempts,
      deliveryLockedUntil: sql`CASE WHEN ${nextAttempts} >= ${CODE_MAX_ATTEMPTS} THEN ${lockIso}::timestamptz ELSE NULL END`,
    })
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.status, BookingStatusEnum.CONFIRMED),
        or(isNull(bookings.deliveryLockedUntil), lte(bookings.deliveryLockedUntil, now)),
      ),
    )
    .returning({
      deliveryCode: bookings.deliveryCode,
      attempts: bookings.deliveryCodeAttempts,
      lockedUntil: bookings.deliveryLockedUntil,
    });

  if (!counted) {
    // Locked or delivered by someone else in the meantime: read again and answer properly
    const [fresh] = await db
      .select({ status: bookings.status, lockedUntil: bookings.deliveryLockedUntil })
      .from(bookings)
      .where(eq(bookings.id, bookingId));
    if (fresh?.lockedUntil && fresh.lockedUntil > new Date()) {
      throw new ApiError(
        429,
        'Too many wrong tries.',
        { unlockAt: fresh.lockedUntil },
        '',
        'CODE_LOCKED',
      );
    }
    throw new ApiError(
      409,
      "This action isn't available for the booking's current status.",
      'INVALID_STATE',
    );
  }

  if (!counted.deliveryCode || !codesMatch(code, counted.deliveryCode)) {
    if (counted.lockedUntil) {
      throw ApiError.fromCode('CODE_LOCKED', { unlockAt: counted.lockedUntil });
    }

    throw ApiError.fromCode('CODE_WRONG', {
      triesLeft: CODE_MAX_ATTEMPTS - counted.attempts,
    });
  }

  //Correct code: one transaction
  await db.transaction(async (tx) => {
    // Status change first. It is the guard, so only one request can win.
    const done = await tx
      .update(bookings)
      .set({
        status: BookingStatusEnum.DELIVERED,
        deliveredAt: new Date(),
        deliveryCodeAttempts: 0,
        deliveryLockedUntil: null,
      })
      .where(and(eq(bookings.id, bookingId), eq(bookings.status, BookingStatusEnum.CONFIRMED)))
      .returning({ id: bookings.id });

    if (!done.length) {
      throw new ApiError(
        409,
        "This action isn't available for the booking's current status.",
        'INVALID_STATE',
      );
    }

    await tx
      .insert(transitStatus)
      .values({
        bookingId,
        status: TRANSIT_STATUS.DELIVERED,
        source: TRANSIT_SOURCE.LSP,
        updatedBy: lspUserId,
        occurredAt: new Date(),
      })
      .onConflictDoNothing({ target: [transitStatus.bookingId, transitStatus.status] });
  });

  // Same hook as before. It does nothing until sockets are built.

  return { bookingId, status: BookingStatusEnum.DELIVERED };
}
