import { formatDateTime } from '../config/formatDate.js';

export const ERROR_MESSAGES = {
  VALIDATION_ERROR: () => 'Please check the highlighted fields.',
  CONTAINER_NOT_AVAILABLE: () => 'This container is no longer available.',
  BOOKING_WINDOW_CLOSED: (d) =>
    `Booking closed at ${formatDateTime(d.closedAt)}, 15 minutes before cut-off (${formatDateTime(d.cutoffAt)}). Please choose another container.`,
  CUTOFF_PASSED: () => 'The cut-off time for this container has passed.',
  CATEGORY_NOT_ALLOWED: (d) => `This container does not accept ${d.category}.`,
  CARGO_TOO_LARGE: () => 'Your cargo does not fit inside this container.',
  BELOW_MIN_CBM: (d) => `This container needs at least ${d.minCbm} CBM per booking.`,
  NOT_ENOUGH_SPACE: (d) => `Only ${d.availableCbm} CBM is left on this container.`,
  NOT_ENOUGH_WEIGHT: (d) => `Only ${d.availableWeightKg} kg of weight capacity is left.`,
  ALREADY_HOLDING: () => 'You already have an active booking on hold for this container.',
  HOLD_LIMIT_REACHED: (d) =>
    `You have ${d.limit} unpaid bookings. Pay for or release one to continue.`,
  HOLD_EXPIRED: () => 'Your hold has ended.',
  CHAT_CLOSED: () => 'This chat is closed. You can still read earlier messages.',
  INVALID_STATE: () => "This action isn't available for the booking's current status.",
  NOT_FOUND: () => 'We could not find that.',
  SERVICE_UNAVAILABLE: () => 'Something went wrong on our side. Please try again.',
  INTERNAL_ERROR: () => 'Something went wrong on our side. Please try again.',
};

const FALLBACK = 'Something went wrong. Please try again.';

export function errorText(error) {
  const code = error?.response?.data?.code;
  const details = error?.response?.data?.details ?? {};
  return (ERROR_MESSAGES[code] ?? (() => FALLBACK))(details);
}
