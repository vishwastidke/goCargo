import { generatePath } from 'react-router-dom';

const APP = '/app';

export const ROUTES = {
  // Public
  LANDING: '/',
  VERIFY_EMAIL_SENT: '/verify-email/sent',
  VERIFY_EMAIL: '/verify-email/:verificationToken',
  ACCOUNT_STATUS: '/account-status',

  // Protected, inside the Shell
  APP,
  PROFILE: `${APP}/profile`,

  BOOKINGS: `${APP}/bookings`,
  BOOKING_DETAIL: `${APP}/bookings/:id`,
  BOOKING_PAY: `${APP}/bookings/:id/pay`,
  FIND: `${APP}/find`,
  BOOK_FORM: `${APP}/book/:containerId`,

  MESSAGES: `${APP}/messages`,
  MESSAGE_THREAD: `${APP}/messages/:bookingId`,

  CONTAINERS: `${APP}/containers`,
  CONTAINER_NEW: `${APP}/containers/new`,
  CONTAINER_EDIT: `${APP}/containers/:id/edit`,
  EARNINGS: `${APP}/earnings`,

  ADMIN: `${APP}/admin/overview`,
  ADMIN_LSPS: `${APP}/admin/lsps`,
  ADMIN_SHIPPERS: `${APP}/admin/shippers`,
  ADMIN_CONTAINERS: `${APP}/admin/containers`,
  ADMIN_BOOKINGS: `${APP}/admin/bookings`,
};

export const bookingPath = (id) => generatePath(ROUTES.BOOKING_DETAIL, { id });
export const payPath = (id) => generatePath(ROUTES.BOOKING_PAY, { id });
export const bookFormPath = (containerId) => generatePath(ROUTES.BOOK_FORM, { containerId });
export const editContainerPath = (id) => generatePath(ROUTES.CONTAINER_EDIT, { id });
export const messagePath = (bookingId) => generatePath(ROUTES.MESSAGE_THREAD, { bookingId });
