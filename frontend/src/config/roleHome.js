// export function getHomePath(user) {
//   const role = user?.data?.role || user?.role;
//   switch (role) {
//     case 'ADMIN':
//       return '/admin';
//     case 'SHIPPER':
//       return '/home';
//     case 'LSP':
//       return '/home';
//     default:
//       return '/';
//   }
// }

import { ROUTES } from '../constants/routes';
import { MENU_TYPES } from '../constants/menuTypes';
export const getRole = (user) => user?.role ?? user?.data?.role;

export function getHomePath(user) {
  switch (getRole(user)) {
    case 'ADMIN':
      return ROUTES.ADMIN;
    case 'SHIPPER':
      return ROUTES.BOOKINGS;
    case 'LSP':
      return ROUTES.CONTAINERS;
    default:
      return ROUTES.LANDING;
  }
}

// MENU_TYPES needs the keys SHIPPER, LSP, ADMIN (LSP_PENDING can be deleted)
export const getMenuType = (user) => MENU_TYPES[getRole(user)] ?? null;
