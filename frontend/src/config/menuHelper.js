import { ROLES } from '../constants/roles';
import { MENU_TYPES } from '../constants/menuTypes';
import { ROUTES } from '../constants/routes';
import { APPROVAL_STATUS, ACCOUNT_STATUS } from './status.js';

export function getMenuType(user) {
  console.log('getuser:', user.data.role);
  if (!user) return null;
  if (user?.data?.role === ROLES.SHIPPER) return MENU_TYPES.SHIPPER;
  if (user?.data?.role === ROLES.ADMIN) return MENU_TYPES.ADMIN;
  if (user?.data?.role === ROLES.LSP) {
    const approved =
      user?.data?.approvalStatus === APPROVAL_STATUS.APPROVED &&
      user?.data?.status !== ACCOUNT_STATUS.SUSPENDED;
    return approved ? MENU_TYPES.LSP : MENU_TYPES.LSP_PENDING;
  }
  return null;
}

const HOME_BY_MENU_TYPE = {
  [MENU_TYPES.SHIPPER]: ROUTES.BOOKINGS,
  [MENU_TYPES.LSP]: ROUTES.CONTAINERS,
  [MENU_TYPES.LSP_PENDING]: ROUTES.ACCOUNT_STATUS,
  [MENU_TYPES.ADMIN]: ROUTES.ADMIN,
};

export function getHomePath(user) {
  return HOME_BY_MENU_TYPE[getMenuType(user)] ?? ROUTES.LANDING;
}
