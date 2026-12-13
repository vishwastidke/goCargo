export const DEMO = {
  get enabled() {
    const val = process.env.DEMO_MODE;
    return val === true || String(val).trim().toLowerCase() === 'true';
  },
};

export function assertDemoMode() {
  if (!DEMO.enabled) {
    throw new Error('Demo data is disabled. Set DEMO_MODE=true to use it.');
  }
}

export function demoPassword() {
  const p = process.env.DEMO_PASSWORD;
  if (!p || p.length < 12)
    throw new Error('Set DEMO_PASSWORD (at least 12 characters) when DEMO_MODE=true');
  return p;
}

export const FAST_LANE = {
  count: 2,
  minLeftToBookMin: 5,
  firstCutoffMin: 25,
  spacingMin: 10,
  departAfterCutoffMin: 2,
  tripMin: 3,
};

export const HANDOVER = {
  count: 2,
  shippers: ['shipper1', 'shipper2'],
};

export const STARTING = {
  deliveredPerShipper: 2,
  expiredPerShipper: 1,
  awaiting: { shippers: ['shipper1', 'shipper2'], each: 1 },
  inTransit: { shippers: ['shipper1'], each: 1 },
  keepHours: 3,
};
