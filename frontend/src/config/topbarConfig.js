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
  {
    path: ROUTES.CONTAINERS,
    title: 'Containers',
    actions: [
      {
        label: 'New container',
        icon: IconPlus,
        to: ROUTES.CONTAINERS_NEW,
        visibleTo: [MENU_TYPES.LSP],
      },
    ],
  },
  { path: bookingPath(':id'), title: 'Booking', actions: [] },
  { path: ROUTES.PROFILE, title: 'Profile', actions: [] },
  // need to add the remaining pages (admin, messages, earnings...) the same way
];

export const DEFAULT_TOPBAR = { title: 'Cargo', actions: [] };

export function getTopbarEntry(pathname) {
  return (
    TOPBAR_CONFIG.find((entry) => matchPath({ path: entry.path, end: true }, pathname)) ??
    DEFAULT_TOPBAR
  );
}
