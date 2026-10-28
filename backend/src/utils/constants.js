export const UserRolesEnum = {
  ADMIN: 'admin',
  SHIPPER: 'SHIPPER',
  LSP: 'LSP',
};

export const AvailableUserRoles = Object.values(UserRolesEnum);

export const UserStatusEnum = {
  PENDING: 'PENDING',
  ACTIVE: 'ACTIVE',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
};

export const AvailableUserStatus = Object.values(UserStatusEnum);

export const BookingStatusEnum = {
  HELD: 'held',
  CONFIRMED: 'confirmed',
  CARGOVERIFIED: 'cargo_verrfied',
  INTRANSIT: 'in_transit',
  DELIVERED: 'delivered',
  EXPIRED: 'expired',
};

export const AvailableBookingStatus = Object.values(BookingStatusEnum);

export const TransitMileStonesEnum = {
  DISPATCHED: 'dispatched',
  INTRANSIT: 'in_transit',
  ARRIVED: 'arrived',
  DESTUFFED: 'destuffed',
  DELIVERED: 'delivered',
};

export const AvailableTransitMileStones = Object.values(TransitMileStonesEnum);
