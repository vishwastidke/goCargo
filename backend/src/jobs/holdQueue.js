import { Queue, Worker } from 'bullmq';
import { createRedisConnection } from '../../config/redis.js';
import { expireHold } from '../services/booking.services.js';
import { runTransitTick } from '../services/transit.services.js';
import { TRANSIT_CONFIG } from '../utils/bookingConfig.js';
import { DEMO } from '../demo/config.js';
import {
  DEMO_JOB,
  DEMO_EVERY_MS,
  DEMO_RESET_JOB,
  runDemoMaintenance,
  runDemoStartup,
} from '../demo/maintenance.js';
import { runDemoReset } from '../demo/reset.js';

const QUEUE_NAME = 'hold-expiry';
const TIMER_BUFFER_MS = 2000;

let queue = null;
let worker = null;
let queueConn = null;
let workerConn = null;

// Anything that needs the queue must go through this, never a stored reference
export function getHoldQueue() {
  if (!queue) throw new Error('QUEUE_NOT_RUNNING');
  return queue;
}

export async function addHoldTimer(bookingId, extensionNo, expiresAt) {
  const delay = Math.max(0, expiresAt.getTime() - Date.now()) + TIMER_BUFFER_MS;
  await getHoldQueue().add(
    'expire-hold',
    { bookingId, extensionNo },
    { jobId: `${bookingId}-${extensionNo}`, delay },
  );
}

async function registerSchedulers(q) {
  await q.upsertJobScheduler(
    'transit-tick',
    { every: TRANSIT_CONFIG.JOB_INTERVAL_MS },
    { name: 'transit-tick', data: {} },
  );

  if (DEMO.enabled) {
    await q.upsertJobScheduler(
      DEMO_JOB,
      { every: DEMO_EVERY_MS },
      { name: DEMO_JOB, opts: { removeOnComplete: true, removeOnFail: 20 } },
    );
    await q.upsertJobScheduler(
      DEMO_RESET_JOB,
      { pattern: '0 3 * * *', tz: 'Asia/Kolkata' },
      { name: DEMO_RESET_JOB, opts: { removeOnComplete: true, removeOnFail: 20 } },
    );
  }
}

export async function startHoldQueue() {
  try {
    queueConn = createRedisConnection({ failFast: true });
    queue = new Queue(QUEUE_NAME, {
      connection: queueConn,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: true,
        removeOnFail: 100,
      },
    });

    await registerSchedulers(queue);

    workerConn = createRedisConnection();
    worker = new Worker(
      QUEUE_NAME,
      async (job) => {
        if (job.name === 'transit-tick') return runTransitTick();
        if (job.name === DEMO_JOB) return runDemoMaintenance();
        if (job.name === DEMO_RESET_JOB) return runDemoReset();
        await expireHold(job.data.bookingId, { mode: 'timer' });
      },
      { connection: workerConn, concurrency: 5 },
    );

    worker.on('failed', (job, err) =>
      console.error(`Hold timer failed for ${job?.id}:`, err.message),
    );
    worker.on('error', (err) => console.error('Worker error:', err.message));

    runDemoStartup().catch((err) => console.error('[demo] startup failed:', err));
  } catch (err) {
    await stopHoldQueue(); // clean up anything half-created, so a retry starts fresh
    throw err;
  }
}

export async function stopHoldQueue() {
  const w = worker,
    q = queue,
    wc = workerConn,
    qc = queueConn;
  // clear first, so addHoldTimer fails fast while we are shutting down
  worker = null;
  queue = null;
  workerConn = null;
  queueConn = null;

  try {
    await w?.close();
  } catch (e) {
    console.error('worker close:', e.message);
  }
  try {
    await q?.close();
  } catch (e) {
    console.error('queue close:', e.message);
  }
  // connections passed in as objects are not closed by BullMQ, so we close them
  await Promise.allSettled([wc?.quit(), qc?.quit()]);
}
