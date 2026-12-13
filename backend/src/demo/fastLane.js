import { and, count, eq, gt, gte, sql } from 'drizzle-orm';
import { db as defaultDb } from '../db/index.js';
import { containers } from '../db/schema.js';
import { BOOKING_CLOSES_BEFORE_CUTOFF_MIN } from '../utils/constants.js';
import { assertDemoMode, FAST_LANE } from './config.js';
import { getDemoIds } from './seedBase.js';
import { buildRow, LOCK_KEY } from './topUpContainers.js';

const MIN = 60_000;

// "departs exactly 2 minutes after cut-off" marks a fast-lane container
const IS_FAST_LANE = sql`${containers.departureAt} - ${containers.cutoffAt} = ${sql.raw(
  `interval '${FAST_LANE.departAfterCutoffMin} minutes'`,
)}`;

const FAST_LANE_TEMPLATE = {
  lsp: 'sahyadri',
  origin: 'ICD Dighi',
  destination: 'JNPT (Nhava Sheva)',
  size: '20FT',
  rate: '1800.00',
  categories: [
    'General cargo',
    'Textiles and garments',
    'Auto parts',
    'Handicrafts',
    'Leather goods',
    'Food and agri (non-perishable)',
  ],
};

export async function ensureFastLane({ db = defaultDb, now = new Date() } = {}) {
  assertDemoMode();

  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${LOCK_KEY})`);

    const { byKey } = await getDemoIds(tx);
    const lspId = byKey[FAST_LANE_TEMPLATE.lsp];
    if (!lspId) throw new Error('Demo LSP is missing. Run seedBase first.');

    const bookableAfter = new Date(
      now.getTime() + (BOOKING_CLOSES_BEFORE_CUTOFF_MIN + FAST_LANE.minLeftToBookMin) * MIN,
    );

    const [{ n }] = await tx
      .select({ n: count() })
      .from(containers)
      .where(
        and(
          eq(containers.lspId, lspId),
          eq(containers.isActive, true),
          gt(containers.cutoffAt, bookableAfter),
          gte(containers.availableCbm, 5), // not already full
          IS_FAST_LANE,
        ),
      );

    const missing = FAST_LANE.count - n;
    if (missing <= 0) return { created: 0 };

    const rows = [];
    for (let i = 0; i < missing; i++) {
      const cutoffAt = new Date(
        now.getTime() + (FAST_LANE.firstCutoffMin + i * FAST_LANE.spacingMin) * MIN,
      );
      const departureAt = new Date(cutoffAt.getTime() + FAST_LANE.departAfterCutoffMin * MIN);
      const estimatedArrivalAt = new Date(departureAt.getTime() + FAST_LANE.tripMin * MIN);
      rows.push(buildRow(FAST_LANE_TEMPLATE, lspId, { departureAt, cutoffAt, estimatedArrivalAt }));
    }
    await tx.insert(containers).values(rows);
    return { created: rows.length };
  });
}
