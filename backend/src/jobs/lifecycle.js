import { startHoldQueue, stopHoldQueue } from './holdQueue.js';
import { expireOverdueHolds, ensureHoldTimersWithRetry } from '../services/booking.services.js';

const IDLE_MS = Number(process.env.IDLE_MINUTES ?? 3) * 60_000;
const START_WAIT_MS = 15_000; // never keep a visitor waiting longer than this

let running = false;
let startPromise = null;
let lastActivity = Date.now();
let chain = Promise.resolve(); // start and stop never overlap
const idleHooks = [];

export function markActive() {
  lastActivity = Date.now();
}

export function onIdle(fn) {
  idleHooks.push(fn);
}

function serial(task) {
  const next = chain.then(task, task);
  chain = next.catch(() => {});
  return next;
}

export function ensureRunning() {
  markActive();
  if (running) return Promise.resolve();
  if (startPromise) return startPromise; // a start is already in progress, so share it

  startPromise = serial(async () => {
    if (running) return;
    await expireOverdueHolds(); // database only, before anything else
    try {
      await startHoldQueue();
      ensureHoldTimersWithRetry().catch((e) =>
        console.error('[lifecycle] timer rebuild failed:', e.message),
      ); // background, not awaited
      running = true;
      console.log('[lifecycle] background work started');
    } catch (err) {
      await stopHoldQueue();
      throw err;
    }
  }).finally(() => {
    startPromise = null;
  });

  return startPromise;
}
// For request handlers: wait for the start, but never fail or hang the request
export async function ensureRunningSoon() {
  if (running) {
    markActive();
    return;
  }
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(resolve, START_WAIT_MS);
  });
  try {
    await Promise.race([ensureRunning(), timeout]);
  } catch (err) {
    console.error('[lifecycle] start failed:', err.message); // pay and release still work
  } finally {
    clearTimeout(timer);
  }
}

function stopIfIdle() {
  return serial(async () => {
    if (!running) return;
    if (Date.now() - lastActivity < IDLE_MS) return; // someone arrived meanwhile
    running = false;
    for (const fn of idleHooks) {
      try { await fn(); } catch (e) { console.error('[lifecycle] idle hook:', e.message);}
    }
    await stopHoldQueue();
    console.log('[lifecycle] idle, background work stopped');
  });
}

setInterval(() => {
  stopIfIdle().catch((e) => console.error('[lifecycle] stop failed:', e.message));
}, 30_000).unref();