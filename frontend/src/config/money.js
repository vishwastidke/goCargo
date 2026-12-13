export function calcAmount(cbm, rate) {
  const cbmHundredths = BigInt(Math.round(Number(cbm) * 100));
  const [rs, paise = ''] = String(rate).split('.');
  const ratePaise = BigInt(rs) * 100n + BigInt((paise + '00').slice(0, 2));
  const product = cbmHundredths * ratePaise; // scaled by 100 x 100
  const rounded = (product + 50n) / 100n; // back to paise, rounded
  const whole = rounded / 100n;
  const frac = String(rounded % 100n).padStart(2, '0');
  return `${whole}.${frac}`;
}

export const formatMoney = (text) =>
  `₹${Number(text).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const shortId = (id) => (id ? id.slice(0, 8).toUpperCase() : '');
