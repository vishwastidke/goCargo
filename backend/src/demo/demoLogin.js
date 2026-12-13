import { and, eq, gt, inArray, sql } from 'drizzle-orm';
import { db as defaultDb } from '../db/index.js';
import { users, bookings } from '../db/schema.js';
import { BookingStatusEnum } from '../utils/constants.js';
import { loginUser } from '../services/auth.services.js';
import { assertDemoMode, demoPassword } from './config.js';
import { DEMO_SHIPPERS, DEMO_LSPS, DEMO_ADMIN } from './data/accounts.js';

export const DEMO_ROLES = ['shipper', 'lsp', 'admin'];

export function choosePoolShipper(rows, rng = Math.random) {
  const fewest = Math.min(...rows.map((r) => r.holds));
  const tied = rows.filter((r) => r.holds === fewest);
  return tied[Math.min(tied.length - 1, Math.floor(rng() * tied.length))].email;
}

export async function pickPoolShipper(db = defaultDb, now = new Date(), rng = Math.random) {
  const rows = await db
    .select({ email: users.email, holds: sql`count(${bookings.id})`.mapWith(Number) })
    .from(users)
    .leftJoin(
      bookings,
      and(
        eq(bookings.shipperId, users.id),
        eq(bookings.status, BookingStatusEnum.HELD),
        gt(bookings.holdExpiresAt, now),
      ),
    )
    .where(
      inArray(
        users.email,
        DEMO_SHIPPERS.map((s) => s.email),
      ),
    )
    .groupBy(users.email);

  if (!rows.length) throw new Error('Demo shippers are missing. Run seedBase first.');
  return choosePoolShipper(rows, rng);
}

export async function demoLoginAs(role) {
  assertDemoMode();
  const email =
    role === 'shipper'
      ? await pickPoolShipper()
      : role === 'lsp'
        ? DEMO_LSPS.find((p) => p.key === 'sahyadri').email
        : DEMO_ADMIN.email;
  return loginUser(email, demoPassword());
}
