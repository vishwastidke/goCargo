import { and, eq } from 'drizzle-orm';
import { db as defaultDb } from '../db/index.js';
import { bookings, containers, users, transitStatus } from '../db/schema.js';
import { BookingStatusEnum, TransitMileStonesEnum } from '../utils/constants.js';
import { ApiError } from '../utils/api-error.js';
import { assertDemoMode } from './config.js';
import { DEMO_DOMAIN } from './data/accounts.js';

export async function getDeliveryCodeHint(bookingId, lspId, db = defaultDb) {
  assertDemoMode();

  const [row] = await db
    .select({ code: bookings.deliveryCode, status: bookings.status, shipperEmail: users.email })
    .from(bookings)
    .innerJoin(containers, eq(containers.id, bookings.containerId))
    .innerJoin(users, eq(users.id, bookings.shipperId))
    .where(and(eq(bookings.id, bookingId), eq(containers.lspId, lspId)));

  if (
    !row ||
    !row.code ||
    row.status !== BookingStatusEnum.CONFIRMED ||
    !row.shipperEmail.endsWith(`@${DEMO_DOMAIN}`)
  )
    throw new ApiError(404, 'Not found');

  const [step] = await db
    .select({ id: transitStatus.id })
    .from(transitStatus)
    .where(
      and(
        eq(transitStatus.bookingId, bookingId),
        eq(transitStatus.status, TransitMileStonesEnum.DESTUFFED),
      ),
    );
  if (!step) throw new ApiError(404, 'Not found');

  return { code: row.code };
}
