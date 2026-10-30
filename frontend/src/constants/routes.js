export const ROUTES = {
  LANDING: '/',
  VERIFY_EMAIL_SENT: '/verify-email/sent',
  VERIFY_EMAIL: '/verify-email',

  PROFILE: '/profile',
  ACCOUNT_STATUS: '/account-status',

  BOOKINGS: '/bookings',
  FIND: '/find',
  MESSAGES: '/messages',
  CONTAINERS: '/containers',
  EARNINGS: '/earnings',

  ADMIN: '/admin',
  ADMIN_LSPS: '/admin/lsps',
  ADMIN_SHIPPERS: '/admin/shippers',
  ADMIN_CONTAINERS: '/admin/containers',
  ADMIN_BOOKINGS: '/admin/bookings',
};

export const bookingPath = (id) => `/bookings/${id}`;
export const payPath = (id) => `/bookings/${id}/pay`;
export const bookFormPath = (containerId) => `/book/${containerId}`;
export const editContainerPath = (id) => `/containers/${id}/edit`;