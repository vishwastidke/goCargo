export const UI_STATE = {
  HELD: 'HELD',
  EXPIRED: 'EXPIRED',
  CONFIRMED: {
    shipper: {
      tone: 'success',
      title: 'Booking confirmed',
      message: (b) => `Gate-in expected after cut-off at ${formatTime(b.container.cutoffAt)}`,
    },
    lsp: {
      tone: 'success',
      title: 'Booking confirmed',
      message: () => 'Payment received. Next automatic update will appear here.',
    },
  },
  GATE_IN: 'GATE_IN',
  IN_TRANSIT: 'IN_TRANSIT',
  ARRIVED: 'ARRIVED',
  DESTUFFED: 'DESTUFFED',
  DELIVERED: 'DELIVERED',
};

export const TRANSIT_STATUS = {
  GATE_IN: 'GATE_IN',
  DISPATCHED: 'DISPATCHED',
  IN_TRANSIT: 'IN_TRANSIT',
  ARRIVED: 'ARRIVED',
  DESTUFFED: 'DESTUFFED',
  DELIVERED: 'DELIVERED',
};

export const TRANSIT_ORDER = [
  'GATE_IN',
  'DISPATCHED',
  'IN_TRANSIT',
  'ARRIVED',
  'DESTUFFED',
  'DELIVERED',
];

export function getBookingUiState(booking, transit = []) {
  if (!booking) return null;
  const status = booking.status?.toUpperCase();
  if (status === 'HELD') return UI_STATE.HELD;
  if (status === 'EXPIRED') return UI_STATE.EXPIRED;
  if (status === 'DELIVERED') return UI_STATE.DELIVERED;

  const last = transit.length ? transit[transit.length - 1].status : null;
  if (last === 'GATE_IN') return UI_STATE.GATE_IN;
  if (last === 'DISPATCHED' || last === 'IN_TRANSIT') return UI_STATE.IN_TRANSIT;
  if (last === 'ARRIVED') return UI_STATE.ARRIVED;
  if (last === 'DESTUFFED') return UI_STATE.DESTUFFED;
  return UI_STATE.CONFIRMED;
}

// "Book again" query values. Reuses the same address-bar prefill as the Find page.
export function buildBookAgainQuery(booking) {
  const params = new URLSearchParams();
  const set = (k, v) => v !== null && v !== undefined && v !== '' && params.set(k, String(v));
  set('length', booking.cargoLength);
  set('width', booking.cargoWidth);
  set('height', booking.cargoHeight);
  set('weightKg', booking.cargoWeightKg);
  set('category', booking.cargoCategory);
  set('consigneeName', booking.consigneeName);
  set('consigneeCompany', booking.consigneeCompany);
  set('consigneeEmail', booking.consigneeEmail);
  set('consigneePhone', booking.consigneePhone);
  return params.toString();
}

// Final states: nothing will change on its own, so polling can stop
export const FINAL_UI_STATES = [UI_STATE.DELIVERED, UI_STATE.EXPIRED];

// Latest step by order, not by time
export function getLatestStep(steps = []) {
  let latest = null;
  for (const s of steps) {
    if (!latest || TRANSIT_ORDER.indexOf(s.status) > TRANSIT_ORDER.indexOf(latest.status)) {
      latest = s;
    }
  }
  return latest;
}

export function isFinalUiState(uiState) {
  return FINAL_UI_STATES.includes(uiState);
}

export function formatDateTime(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

const STEP_LABEL = {
  GATE_IN: 'Gate-in done',
  DISPATCHED: 'Dispatched',
  IN_TRANSIT: 'In transit',
  ARRIVED: 'Arrived',
  DESTUFFED: 'Destuffed',
  DELIVERED: 'Delivered',
};

export function getTransitBannerContent(uiState, { booking, container, latestStep }) {
  switch (uiState) {
    case UI_STATE.CONFIRMED:
      return {
        tone: 'success',
        icon: 'circle-check',
        title: 'Booking confirmed',
        message: `Gate-in expected after cut-off at ${formatDateTime(booking?.container?.cutoffAt)}.`,
      };

    case UI_STATE.GATE_IN:
      return {
        tone: 'accent',
        icon: 'checkbox',
        title: 'Gate-in done',
        message: `Cargo will depart at ${formatDateTime(booking?.container?.departureAt)}`,
      };

    case UI_STATE.IN_TRANSIT:
      return {
        tone: 'accent',
        icon: 'train',
        title: 'Your cargo is on the way',
        message: latestStep
          ? `Last update: ${STEP_LABEL[latestStep.status]}, ${formatDateTime(latestStep.occurredAt)}.`
          : '',
      };

    case UI_STATE.ARRIVED:
      return {
        tone: 'accent',
        icon: 'map',
        title: 'Cargo reached destination',
        message: `Arrived ${formatDateTime(latestStep?.occurredAt)}. The delivery code is created once the cargo is destuffed.`,
      };

    case UI_STATE.DESTUFFED:
      return {
        tone: 'accent',
        icon: 'key',
        title: 'Cargo is ready for handover',
        message: 'Share this code only with the person handing over your cargo.',
        showCode: true,
      };

    case UI_STATE.DELIVERED:
      return {
        tone: 'success',
        icon: 'circle-check',
        title: 'Delivered',
        message: booking.deliveredAt
          ? `Handed over on ${formatDateTime(booking.deliveredAt)}.`
          : '',
      };
    default:
      return null;
  }
}

// Which status the user sees in the table and pill
export const getDisplayStatus = (booking) =>
  (booking.latestTransit ?? booking.status)?.toUpperCase();
