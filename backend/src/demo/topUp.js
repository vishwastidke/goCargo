import { db as defaultDb } from '../db/index.js';
import { topUpContainers } from './topUpContainers.js';
import { addFillerBookings } from './fillContainers.js';

export function topUpDemo({ db = defaultDb, now = new Date(), rng = Math.random } = {}) {
  return topUpContainers({
    db,
    now,
    onCreated: (tx, created) => addFillerBookings(tx, created, { now, rng }),
  });
}
