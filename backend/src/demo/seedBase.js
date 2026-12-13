import { randomBytes } from 'crypto';
import { inArray } from 'drizzle-orm';
import { db as defaultDb } from '../db/index.js';
import { users, lspProfile, shipperProfile, terminals } from '../db/schema.js';
import { hashPassword } from '../utils/password.js';
import { UserRolesEnum } from '../utils/constants.js';
import { assertDemoMode, demoPassword } from './config.js';
import { TERMINALS } from './data/terminals.js';
import { DEMO_LSPS, DEMO_SHIPPERS, MARKET_SHIPPER, DEMO_ADMIN } from './data/accounts.js';

export async function seedBase(db = defaultDb) {
  assertDemoMode();

  const now = new Date();

  const passwordHash = await hashPassword(demoPassword());

  await db.insert(terminals).values(TERMINALS).onConflictDoNothing();

  const people = [
    ...DEMO_LSPS.map((p) => ({ ...p, role: UserRolesEnum.LSP })),
    ...[...DEMO_SHIPPERS, MARKET_SHIPPER].map((p) => ({ ...p, role: UserRolesEnum.SHIPPER })),
    { ...DEMO_ADMIN, role: UserRolesEnum.ADMIN },
  ];

  await db
    .insert(users)
    .values(
      people.map((p) => ({
        name: p.name,
        email: p.email,
        passwordHash,
        role: p.role,
        emailVerifiedAt: now,
      })),
    )
    .onConflictDoUpdate({ target: users.email, set: { passwordHash } });

  const ids = await getDemoIds(db);

  await db
    .insert(lspProfile)
    .values(
      DEMO_LSPS.map((p) => ({
        userId: ids.byKey[p.key],
        companyName: p.companyName,
        companyAddress: p.address,
        contact: p.contact,
        approvalStatus: p.approval,
      })),
    )
    .onConflictDoNothing();

  await db
    .insert(shipperProfile)
    .values(
      [...DEMO_SHIPPERS, MARKET_SHIPPER].map((p) => ({
        userId: ids.byKey[p.key],
        companyName: p.companyName,
        companyAddress: p.address,
        contact: p.contact,
      })),
    )
    .onConflictDoNothing();

  return ids;
}

export async function getDemoIds(db = defaultDb) {
  const all = [...DEMO_LSPS, ...DEMO_SHIPPERS, MARKET_SHIPPER, DEMO_ADMIN];
  const rows = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(
      inArray(
        users.email,
        all.map((p) => p.email),
      ),
    );
  const idByEmail = new Map(rows.map((r) => [r.email, r.id]));
  const byKey = Object.fromEntries(all.map((p) => [p.key, idByEmail.get(p.email)]));
  return { byKey };
}
