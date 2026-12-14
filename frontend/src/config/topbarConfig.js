import { matchPath } from 'react-router-dom';
import { IconSearch, IconPlus } from '@tabler/icons-react';
import { ROUTES, bookingPath } from '../constants/routes';
import { MENU_TYPES } from '../constants/menuTypes';

export const TOPBAR_CONFIG = [
  {
    path: ROUTES.BOOKINGS,
    title: 'Bookings',
    actions: [
      { label: 'Find space', icon: IconSearch, to: ROUTES.FIND, visibleTo: [MENU_TYPES.SHIPPER] },
    ],
  },
  { path: ROUTES.FIND, title: 'Find space', actions: [] },
  { path: ROUTES.BOOK_FORM, title: 'Book Container', actions: [] },
  { path: ROUTES.BOOKING_DETAIL, title: 'Booking Details', actions: [] },
  {
    path: ROUTES.CONTAINERS,
    title: 'Containers',
    actions: [
      {
        label: 'New container',
        icon: IconPlus,
        to: ROUTES.CONTAINER_NEW,
        visibleTo: [MENU_TYPES.LSP],
      },
    ],
  },
  { path: bookingPath(':id'), title: 'Booking', actions: [] },
  { path: ROUTES.PROFILE, title: 'Profile', actions: [] },
  { path: ROUTES.ADMIN, title: 'Dashboard ', actions: [] },
  { path: ROUTES.ADMIN_BOOKINGS, title: 'Booking Details', actions: [] },
  { path: ROUTES.ADMIN_CONTAINERS, title: 'Container Details', actions: [] },
  { path: ROUTES.ADMIN_SHIPPERS, title: 'Exporter Details', actions: [] },
  { path: ROUTES.ADMIN_LSPS, title: 'LSPs Details', actions: [] },
  { path: ROUTES.MESSAGES, title: 'Messages', actions: [] },
  { path: ROUTES.MESSAGE_THREAD, title: 'Messages', actions: [] },
  { path: ROUTES.BOOKING_PAY, title: 'Payments', actions: [] },
  { path: ROUTES.EARNINGS, title: 'Earnings', actions: [] },
];

export const DEFAULT_TOPBAR = { title: 'Cargo', actions: [] };

export function getTopbarEntry(pathname) {
  return (
    TOPBAR_CONFIG.find((entry) => matchPath({ path: entry.path, end: true }, pathname)) ??
    DEFAULT_TOPBAR
  );
}
