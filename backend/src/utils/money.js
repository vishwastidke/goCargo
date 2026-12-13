// Money is text. All maths is done on whole paise using BigInt, never plain decimals.
const RATE_RE = /^\d+(\.\d{1,2})?$/;

export function toPaise(rate) {
  const s = String(rate);
  if (!RATE_RE.test(s)) throw new Error(`Invalid money value: ${s}`);
  const [rupees, paise = ''] = s.split('.');
  return BigInt(rupees) * 100n + BigInt((paise + '00').slice(0, 2));
}

export function formatPaise(p) {
  return `${p / 100n}.${(p % 100n).toString().padStart(2, '0')}`;
}

// amount = CBM x rate, rounded to 2 decimals (half up). Returns text like "1234.50"
export function calcAmount(cbm, rate) {
  const cbmHundredths = BigInt(Math.round(cbm * 100));
  const product = cbmHundredths * toPaise(rate); // units of 1/10000 rupee
  return formatPaise((product + 50n) / 100n);
}

export const formatRupees = (text) =>
  '₹' + Number(text).toLocaleString('en-IN', { minimumFractionDigits: 2 });
