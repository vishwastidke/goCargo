import { and, gte, inArray, sql } from 'drizzle-orm';
import { db as defaultDb } from '../db/index.js';
import { containers } from '../db/schema.js';
import { assertDemoMode, DEMO } from './config.js';
import { nextDepartures } from './time.js';
import { getDemoIds } from './seedBase.js';
import { SERVICE_TEMPLATES, SIZES } from './data/templates.js';

export const LOCK_KEY = 727301; // one fixed number shared by every demo job that changes containers

const keyOf = (lspId, origin, dest, type, departureAt) =>
  `${lspId}|${origin}|${dest}|${type}|${new Date(departureAt).getTime()}`;

export function buildRow(t, lspId, slot) {
  const size = SIZES[t.size];
  return {
    lspId,
    originTerminal: t.origin,
    destinationTerminal: t.destination,
    containerType: size.type,
    departureAt: slot.departureAt,
    cutoffAt: slot.cutoffAt,
    estimatedArrivalAt: slot.estimatedArrivalAt,
    containerLength: size.l,
    containerWidth: size.w,
    containerHeight: size.h,
    totalCbm: size.totalCbm,
    availableCbm: size.totalCbm,
    totalWeightKg: size.totalWeightKg,
    availableWeightKg: size.totalWeightKg,
    minCbmRequired: size.minCbm,
    pricePerCbm: t.rate,
    categoriesAllowed: t.categories,
    isActive: true,
  };
}

export async function topUpContainers({ db = defaultDb, now = new Date(), onCreated } = {}) {
  assertDemoMode();

  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${LOCK_KEY})`);

    const { byKey } = await getDemoIds(tx);
    const lspIds = [...new Set(SERVICE_TEMPLATES.map((t) => byKey[t.lsp]))];

    // query for everything that already exists (no query per slot)
    const existing = await tx
      .select({
        lspId: containers.lspId,
        o: containers.originTerminal,
        d: containers.destinationTerminal,
        type: containers.containerType,
        departureAt: containers.departureAt,
      })
      .from(containers)
      .where(and(inArray(containers.lspId, lspIds), gte(containers.departureAt, now)));
    const seen = new Set(existing.map((c) => keyOf(c.lspId, c.o, c.d, c.type, c.departureAt)));

    const rows = [];
    for (const t of SERVICE_TEMPLATES) {
      const lspId = byKey[t.lsp];
      if (!lspId) throw new Error(`Demo LSP "${t.lsp}" is missing. Run seedBase first.`);
      for (const slot of nextDepartures(t, { weeks: DEMO.horizonWeeks, now })) {
        const k = keyOf(lspId, t.origin, t.destination, SIZES[t.size].type, slot.departureAt);
        if (seen.has(k)) continue;
        seen.add(k);

        rows.push(buildRow(t, lspId, slot));
      }
    }

    const created = rows.length ? await tx.insert(containers).values(rows).returning() : [];
    const extra = created.length && onCreated ? await onCreated(tx, created) : undefined;
    return { created, extra };
  });
}
