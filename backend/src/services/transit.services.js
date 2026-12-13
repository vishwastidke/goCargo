import { and, asc, eq, gt, inArray, isNull, lte, notExists, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { bookings, containers, lspProfile, transitStatus } from '../db/schema.js';
import {
  BookingStatusEnum,
  TRANSIT_STATUS,
  TRANSIT_ORDER,
  TRANSIT_SOURCE,
} from '../utils/constants.js';
import { TRANSIT_CONFIG, DELIVERY_CODE_LENGTH } from '../utils/bookingConfig.js';
import crypto from 'node:crypto';
import { sendEmail } from '../services/email.services.js';
import { emitBookingUpdated } from '../../socket/emmiter.js';

const MINUTE = 60 * 1000;

// Steps the system moves on its own. DELIVERED only happens via the LSP's code.
const AUTO_STEPS = TRANSIT_ORDER.filter((s) => s !== 'DELIVERED');

// When each automatic step becomes due for a container
export function getStepDueTimes(container) {
  const departure = new Date(container.departureAt).getTime();
  const arrival = new Date(container.estimatedArrivalAt).getTime();

  return {
    GATE_IN: new Date(container.cutoffAt),
    DISPATCHED: new Date(departure),
    IN_TRANSIT: new Date(departure + TRANSIT_CONFIG.GAP_AFTER_DEPARTURE_MIN * MINUTE),
    ARRIVED: new Date(arrival),
    DESTUFFED: new Date(arrival + TRANSIT_CONFIG.GAP_AFTER_ARRIVAL_MIN * MINUTE),
  };
}

// Returns the overdue steps, in order, each with the time it was scheduled for.
// lastStatus = latest saved transit step (null if none yet).
function getDueSteps(container, lastStatus, now = new Date()) {
  const dueTimes = getStepDueTimes(container);
  const startIndex = lastStatus ? AUTO_STEPS.indexOf(lastStatus) + 1 : 0;

  // Already at DESTUFFED or DELIVERED: nothing automatic is left
  if (lastStatus && startIndex === 0) return [];

  const due = [];
  for (const step of AUTO_STEPS.slice(startIndex)) {
    if (dueTimes[step] > now) break; // keep the order, stop at the first step not yet due
    due.push({ status: step, occurredAt: dueTimes[step] });
  }
  return due;
}

// For the LSP table's "Next action" column
export function getNextStep(container, lastStatus) {
  const startIndex = lastStatus ? AUTO_STEPS.indexOf(lastStatus) + 1 : 0;
  if (lastStatus && startIndex === 0) return null;
  const step = AUTO_STEPS[startIndex];
  return step ? { status: step, dueAt: getStepDueTimes(container)[step] } : null;
}

function generateDeliveryCode() {
  const max = 10 ** DELIVERY_CODE_LENGTH;
  return String(crypto.randomInt(0, max)).padStart(DELIVERY_CODE_LENGTH, '0');
}

async function sendDeliveryCodeEmail({ booking, container, lspName, code }) {
  // Never log the code
  await sendEmail({
    email: booking.consigneeEmail,
    subject: 'Your cargo is ready for handover: delivery code',
    mailgenContent: {
      body: {
        name: booking.consigneeName,
        intro: `Your cargo on the route ${container.originTerminal} to ${container.destinationTerminal} (${lspName}) has been destuffed and is ready for handover.`,
        dictionary: { 'Delivery code': code },
        outro: 'Share this code only with the person handing over your cargo.',
      },
    },
  });
}

// Moves one booking forward. One transaction per booking.
async function advanceBooking({ booking, container, lspName }, lastStatus, now) {
  const due = getDueSteps(container, lastStatus, now);
  if (!due.length) return;

  let newCode = null;
  let changed = false;
  await db.transaction(async (tx) => {
    for (const step of due) {
      // "Each step once" rule: if another run already added it, skip quietly
      const inserted = await tx
        .insert(transitStatus)
        .values({
          bookingId: booking.id,
          status: step.status,
          source: TRANSIT_SOURCE.SYSTEM,
          occurredAt: step.occurredAt,
        })
        .onConflictDoNothing({ target: [transitStatus.bookingId, transitStatus.status] })
        .returning({ id: transitStatus.id });

      if (!inserted.length) continue;
      changed = true;

      if (step.status === TRANSIT_STATUS.DESTUFFED) {
        const code = generateDeliveryCode();
        const updated = await tx
          .update(bookings)
          .set({ deliveryCode: code })
          .where(
            and(
              eq(bookings.id, booking.id),
              eq(bookings.status, BookingStatusEnum.CONFIRMED),
              isNull(bookings.deliveryCode),
            ),
          )
          .returning({ id: bookings.id });
        if (updated.length) newCode = code;
      }
    }
  });
  if (changed) emitBookingUpdated(booking.id);
  // Only after the commit
  if (newCode) {
    try {
      await sendDeliveryCodeEmail({ booking, container, lspName, code: newCode });
    } catch (err) {
      console.error(`Delivery code email failed for booking ${booking.id}`);
    }
  }
}

export async function runTransitTick(now = new Date()) {
  let lastId = null;

  while (true) {
    const rows = await db
      .select({ booking: bookings, container: containers, lspName: lspProfile.companyName })
      .from(bookings)
      .innerJoin(containers, eq(bookings.containerId, containers.id))
      .innerJoin(lspProfile, eq(containers.lspId, lspProfile.userId))
      .where(
        and(
          eq(bookings.status, BookingStatusEnum.CONFIRMED),
          lte(containers.cutoffAt, now), // nothing is due before cut-off
          lastId ? gt(bookings.id, lastId) : undefined,
          // skip bookings already waiting for the delivery code
          notExists(
            db
              .select({ one: sql`1` })
              .from(transitStatus)
              .where(
                and(
                  eq(transitStatus.bookingId, bookings.id),
                  eq(transitStatus.status, TRANSIT_STATUS.DESTUFFED),
                ),
              ),
          ),
        ),
      )
      .orderBy(asc(bookings.id))
      .limit(TRANSIT_CONFIG.BATCH_SIZE);

    if (!rows.length) break;
    lastId = rows[rows.length - 1].booking.id;

    // Latest step per booking, by order (not by time)
    const stepRows = await db
      .select({ bookingId: transitStatus.bookingId, status: transitStatus.status })
      .from(transitStatus)
      .where(
        inArray(
          transitStatus.bookingId,
          rows.map((r) => r.booking.id),
        ),
      );

    const latest = new Map();
    for (const s of stepRows) {
      const current = latest.get(s.bookingId);
      if (!current || TRANSIT_ORDER.indexOf(s.status) > TRANSIT_ORDER.indexOf(current)) {
        latest.set(s.bookingId, s.status);
      }
    }

    for (const row of rows) {
      try {
        await advanceBooking(row, latest.get(row.booking.id) ?? null, now);
      } catch (err) {
        // One bad booking must not stop the rest
        console.error(
          `[tick] update failed for booking ${row.booking.id}:`,
          err.cause?.message ?? err.message,
          '| code:',
          err.cause?.code,
          '| detail:',
          err.cause?.detail,
          '| constraint:',
          err.cause?.constraint,
        );
      }
    }

    if (rows.length < TRANSIT_CONFIG.BATCH_SIZE) break;
  }
}

export async function getLatestStatusMap(bookingIds) {
  if (!bookingIds.length) return new Map();

  const rows = await db
    .select({ bookingId: transitStatus.bookingId, status: transitStatus.status })
    .from(transitStatus)
    .where(inArray(transitStatus.bookingId, bookingIds));

  const latest = new Map();
  for (const r of rows) {
    const current = latest.get(r.bookingId);
    if (!current || TRANSIT_ORDER.indexOf(r.status) > TRANSIT_ORDER.indexOf(current)) {
      latest.set(r.bookingId, r.status);
    }
  }
  return latest;
}
