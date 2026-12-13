import { and, eq, like, lt, not, sql } from 'drizzle-orm';
import { db as defaultDb } from '../db/index.js';
import { users, lspProfile, bookings, containers } from '../db/schema.js';
import { UserRolesEnum } from '../utils/constants.js';
import { DEMO, assertDemoMode } from './config.js';
import { DEMO_DOMAIN, DEMO_LSPS } from './data/accounts.js';
import { LOCK_KEY } from './topUpContainers.js';
import { getDemoIds } from './seedBase.js';
import { refreshDemo } from './maintenance.js';

const DAY = 86_400_000;

async function databaseName(db) {
  const res = await db.execute(sql`select current_database() as name`);
  return (res.rows ?? res)[0].name;
}

export async function assertSafeToReset(db = defaultDb) {
  assertDemoMode();
  const name = await databaseName(db);
  if (process.env.DEMO_RESET_CONFIRM !== name) {
    throw new Error(
      `Refusing to reset database "${name}". Set DEMO_RESET_CONFIRM to this exact name, but only if it is the demo database.`,
    );
  }
}

export async function resetDemo({ db = defaultDb, now = new Date() } = {}) {
  await assertSafeToReset(db);

  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${LOCK_KEY})`);

    await tx.delete(bookings);
    await tx.delete(containers);

    await tx
      .delete(users)
      .where(
        and(
          not(like(users.email, `%@${DEMO_DOMAIN}`)),
          not(eq(users.role, UserRolesEnum.ADMIN)),
          lt(users.createdAt, new Date(now.getTime() - DAY)),
        ),
      );

    const { byKey } = await getDemoIds(tx);
    for (const p of DEMO_LSPS) {
      if (!byKey[p.key]) continue;
      await tx
        .update(lspProfile)
        .set({ approvalStatus: p.approval })
        .where(eq(lspProfile.userId, byKey[p.key]));
    }
    await tx
      .update(users)
      .set({ refreshToken: null })
      .where(like(users.email, `%@${DEMO_DOMAIN}`));
  });

  return refreshDemo();
}

export async function runDemoReset() {
  if (!DEMO.enabled) return;
  console.log('[demo] reset:', await resetDemo());
}
