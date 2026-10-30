import {
  IconListDetails,
  IconMessage2,
  IconCurrencyDollar,
  IconContainer,
  IconProgressHelp,
  IconBuildingWarehouse,
  IconUsers,
  IconLayoutDashboard,
} from '@tabler/icons-react';
import { MENU_TYPES } from '../constants/menuTypes';
import { ROUTES } from '../constants/routes';

export const NAV_CONFIG = {
  [MENU_TYPES.SHIPPER]: [
    { label: 'Bookings', path: ROUTES.BOOKINGS, icon: IconListDetails },
    { label: 'Messages', path: ROUTES.MESSAGES, icon: IconMessage2 },
    { label: 'Payments', path: ROUTES.PAYMENTS, icon: IconCurrencyDollar },
  ],
  [MENU_TYPES.LSP]: [
    { label: 'Containers', path: ROUTES.CONTAINERS, icon: IconContainer },
    { label: 'Bookings', path: ROUTES.BOOKINGS, icon: IconListDetails },
    { label: 'Messages', path: ROUTES.MESSAGES, icon: IconMessage2 },
    { label: 'Earnings', path: ROUTES.EARNINGS, icon: IconCurrencyDollar },
  ],
  [MENU_TYPES.LSP_PENDING]: [
    { label: 'Status', path: ROUTES.ACCOUNT_STATUS, icon: IconProgressHelp },
  ],
  [MENU_TYPES.ADMIN]: [
    { label: 'Overview', path: ROUTES.ADMIN, icon: IconLayoutDashboard },
    { label: 'Shipper', path: ROUTES.ADMIN_SHIPPERS, icon: IconUsers },
    { label: 'LSPs', path: ROUTES.ADMIN_SHIPPERS, icon: IconBuildingWarehouse },
    { label: 'Bookings', path: ROUTES.ADMIN_BOOKINGS, icon: IconListDetails },
    { label: 'Containers', path: ROUTES.ADMIN_CONTAINERS, icon: IconContainer },
  ],
};
