export const UserRolesEnum = {
  ADMIN: 'ADMIN',
  SHIPPER: 'SHIPPER',
  LSP: 'LSP',
};

export const AvailableUserRoles = Object.values(UserRolesEnum);

export const UserStatusEnum = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
};

export const BookingStatusEnum = {
  HELD: 'held',
  CONFIRMED: 'confirmed',
  CARGOVERIFIED: 'cargo_verrfied',
  INTRANSIT: 'in_transit',
  DELIVERED: 'delivered',
  EXPIRED: 'expired',
};

export const TransitMileStonesEnum = {
  GATE_IN: 'GATE_IN',
  DISPATCHED: 'DISPATCHED',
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

export const AvailableTransitMileStones = Object.values(TransitMileStonesEnum);

export const CATEGORIES = [
  'Textiles and garments',
  'Auto parts',
  'Machinery parts',
  'Handicrafts',
  'Leather goods',
  'Food and agri (non-perishable)',
  'General cargo',
  'Hardware and tools',
];
export const CONTAINER_TYPES = ['20FT', '40FT', '40HC'];

export const BOOKING_CLOSES_BEFORE_CUTOFF_MIN = 15;

export const TRANSIT_SOURCE = Object.freeze({ SYSTEM: 'SYSTEM', LSP: 'LSP' });

export function calcCbm(length, width, height) {
  const raw = Number((length * width * height).toFixed(6));
  const hundredths = Math.ceil(Number((raw * 100).toFixed(6)));
  const cbm = Number((hundredths / 100).toFixed(2));
  return cbm;
}

export const CHAT = {
  MAX_LENGTH: 1000,
  PAGE_SIZE: 30,
};

export const CHAT_ERROR = {
  CHAT_CLOSED: 'CHAT_CLOSED',
};

// One rule, used by backend and frontend: chat is open only while
// the booking is HELD or CONFIRMED.
export const isChatOpen = (status) =>
  status === BookingStatusEnum.HELD || status === BookingStatusEnum.CONFIRMED;

export const CHAT_EVENTS = {
  MESSAGE: 'chat:message', // full message, to people with that chat open
  INBOX_UPDATED: 'inbox:updated', // small signal, to each person's own room (list + dots)
  READ: 'chat:read', // my other tabs clear the dot
  BOOKING_UPDATED: 'booking:updated',
};

// Messages the browser sends to the server
export const SOCKET_ACTIONS = {
  JOIN_BOOKING: 'booking:join',
  LEAVE_BOOKING: 'booking:leave',
};

// Room names in one place so nobody types them by hand
export const ROOMS = {
  booking: (id) => `booking:${id}`,
  user: (id) => `user:${id}`,
};

export const THREAD_LIST_LIMIT = 100;
export const PREVIEW_LENGTH = 80;
