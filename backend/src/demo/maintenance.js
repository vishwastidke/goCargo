import { DEMO } from './config.js';
import { seedBase } from './seedBase.js';
import { topUpDemo } from './topUp.js';
import { ensureFastLane } from './fastLane.js';
import { ensureReadyForHandover } from './handover.js';
import { settleMarketBookings } from './settleMarket.js';
import { ensureStartingBookings } from './startingBookings.js';

export const DEMO_JOB = 'demo-maintenance';
export const DEMO_EVERY_MS = 10 * 60 * 1000;
export const DEMO_RESET_JOB = 'demo-reset';

export async function refreshDemo() {
  const top = await topUpDemo();
  const fast = await ensureFastLane();
  const handover = await ensureReadyForHandover();
  const settled = await settleMarketBookings();
  const starting = await ensureStartingBookings(); // needs the future containers from the top-up
  return {
    containers: top.created.length,
    fill: top.extra,
    fastLane: fast.created,
    handover: handover.created,
    settled,
    starting,
  };
}

const changed = (r) =>
  r.containers ||
  r.fastLane ||
  r.handover ||
  r.settled ||
  Object.entries(r.starting).some(([key, value]) => key !== 'skipped' && value);

export async function runDemoStartup() {
  if (!DEMO.enabled) return;
  await seedBase();
  console.log('[demo] startup:', await refreshDemo());
}

export async function runDemoMaintenance() {
  if (!DEMO.enabled) return;
  const r = await refreshDemo();
  if (changed(r)) console.log('[demo] refreshed:', r);
}
