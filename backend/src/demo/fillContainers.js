import { eq } from 'drizzle-orm';
import { containers, bookings } from '../db/schema.js';
import { BookingStatusEnum } from '../utils/constants.js';
import { getDemoIds } from './seedBase.js';
import { MARKET_SHIPPER } from './data/accounts.js';

const DAY = 86_400_000;
const FULL_SHARE = 0.08;
const INACTIVE_SHARE = 0.03;
const PARTIAL_SHARE = 0.55;
const FILL_MIN = 0.2;
const FILL_MAX = 0.8;
const KG_PER_CBM = 250;
const PROTECT_DAYS = 3; // containers leaving sooner than this are never full or inactive

const CONSIGNEES = [
  {
    name: 'Ahmed Al Mansoori',
    company: 'Gulf Star Trading LLC',
    email: 'ahmed@gulfstar.example.com',
  },
  { name: 'Priya Nair', company: 'Nair Global Imports', email: 'priya@nairglobal.example.com' },
  { name: 'Lukas Weber', company: 'Weber Handels GmbH', email: 'lukas@weber.example.com' },
  { name: 'Sara Haddad', company: 'Levant Wholesale Co', email: 'sara@levant.example.com' },
];

export const round2 = (n) => Math.round(n * 100) / 100;

export function amountText(cbm, rate) {
  const cbmHundredths = Math.round(cbm * 100);
  const rateCents = Math.round(Number(rate) * 100);
  const cents = Math.round((cbmHundredths * rateCents) / 100);
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

export function chooseFill(rng) {
  const roll = rng();
  if (roll < FULL_SHARE) return { kind: 'full' };
  if (roll < FULL_SHARE + INACTIVE_SHARE) return { kind: 'inactive' };
  if (roll < FULL_SHARE + INACTIVE_SHARE + PARTIAL_SHARE) {
    return { kind: 'partial', fraction: FILL_MIN + rng() * (FILL_MAX - FILL_MIN) };
  }
  return { kind: 'none' };
}

export async function addFillerBookings(tx, created, { now = new Date(), rng = Math.random } = {}) {
  const { byKey } = await getDemoIds(tx);
  const marketId = byKey[MARKET_SHIPPER.key];
  if (!marketId) throw new Error('Market shipper is missing. Run seedBase first.');

  const summary = { partial: 0, full: 0, inactive: 0, untouched: 0 };
  const newBookings = [];
  const updates = [];

  for (const c of created) {
    const soon = c.departureAt.getTime() - now.getTime() <= PROTECT_DAYS * DAY;
    let plan = chooseFill(rng);
    if (soon && (plan.kind === 'full' || plan.kind === 'inactive')) plan = { kind: 'none' };

    if (plan.kind === 'none') {
      summary.untouched++;
      continue;
    }
    if (plan.kind === 'inactive') {
      updates.push({ id: c.id, set: { isActive: false } });
      summary.inactive++;
      continue;
    }

    const bookedCbm = plan.kind === 'full' ? c.totalCbm : round2(c.totalCbm * plan.fraction);
    const bookedKg = Math.min(round2(bookedCbm * KG_PER_CBM), c.totalWeightKg);
    const consignee = pick(CONSIGNEES, rng);

    newBookings.push({
      containerId: c.id,
      shipperId: marketId,
      cargoWeightKg: bookedKg,
      cargoCategory: pick(c.categoriesAllowed, rng),
      bookedCbm,
      ratePerCbm: c.pricePerCbm,
      totalAmount: amountText(bookedCbm, c.pricePerCbm),
      consigneeName: consignee.name,
      consigneeCompany: consignee.company,
      consigneeEmail: consignee.email,
      status: BookingStatusEnum.CONFIRMED,
      confirmedAt: now,
    });
    updates.push({
      id: c.id,
      set: {
        availableCbm: round2(c.totalCbm - bookedCbm),
        availableWeightKg: round2(c.totalWeightKg - bookedKg),
      },
    });
    summary[plan.kind]++;
  }

  if (newBookings.length) await tx.insert(bookings).values(newBookings);
  for (const u of updates) {
    await tx.update(containers).set(u.set).where(eq(containers.id, u.id));
  }
  return summary;
}
