import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ROUTES } from '../constants/routes';

import Shell from '../components/layout/Shell';
import ProtectedRoute from '../gaurds/ProtectedRoutes';
import RoleRoute from '../gaurds/RoleRoutes';
import HomeRedirect from '../gaurds/HomeRedirect';

import App from '../App';
import CheckEmail from '../features/auth/pages/CheckEmail';
import VerifyEmail from '../features/auth/pages/VerifyEmail';
import Profile from '../features/profile/pages/Profile';
import BookingsPage from '../features/bookings/pages/BookingsPage';
import BookingPage from '../features/bookings/pages/BookingPage';
import PaymentPage from '../features/bookings/pages/PaymentPage';
import SearchContainer from '../features/filter/pages/SearchContainer';
import BookingFormPage from '../features/bookings/pages/BookingFormPage';
import ContainersPage from '../features/containers/pages/ContainersPage';
import ContainerFormPage from '../features/containers/pages/ContainerFormPage';
import EarningsPage from '../features/earnings/pages/EarningsPage';
import MessagesPage from '../features/messages/pages/MessagesPage';
import AdminOverviewPage from '../features/admin/pages/AdminOverviewPage';
import LspsPage from '../features/admin/pages/LspsPage';
import ShippersPage from '../features/admin/pages/ShippersPage';
import AdminContainersPage from '../features/admin/pages/AdminContainersPage';
import AdminBookingsPage from '../features/admin/pages/AdminBookingsPage';
import ApprovalStatus from '../features/auth/pages/ApprovalStatus';
const SHIPPER = ['SHIPPER'];
const LSP = ['LSP'];
const ADMIN = ['ADMIN'];
const SHIPPER_LSP = ['SHIPPER', 'LSP'];
const ALL = ['SHIPPER', 'LSP', 'ADMIN'];

export const router = createBrowserRouter([
  // ---- Public ----
  { path: ROUTES.LANDING, element: <App /> }, // login and signup are pop-ups here
  { path: ROUTES.VERIFY_EMAIL_SENT, element: <CheckEmail /> },
  { path: ROUTES.VERIFY_EMAIL, element: <VerifyEmail /> },
  { path: ROUTES.ACCOUNT_STATUS, element: <ApprovalStatus /> },

  // ---- Protected: everything inside the Shell ----
  {
    path: ROUTES.APP,
    element: <ProtectedRoute />,
    children: [
      {
        element: <Shell />, // must render <Outlet />
        children: [
          { index: true, element: <HomeRedirect /> },
          { path: ROUTES.PROFILE, element: <Profile /> },

          // Shipper + LSP
          {
            element: <RoleRoute allow={SHIPPER_LSP} />,
            children: [
              { path: ROUTES.BOOKINGS, element: <BookingsPage /> },
              { path: ROUTES.MESSAGES, element: <MessagesPage /> },
              { path: ROUTES.MESSAGE_THREAD, element: <MessagesPage /> },
            ],
          },
          // One booking page for every role (admin is read-only)
          {
            element: <RoleRoute allow={ALL} />,
            children: [{ path: ROUTES.BOOKING_DETAIL, element: <BookingPage /> }],
          },
          // Shipper only
          {
            element: <RoleRoute allow={SHIPPER} />,
            children: [
              { path: ROUTES.FIND, element: <SearchContainer /> },
              { path: ROUTES.BOOK_FORM, element: <BookingFormPage /> },
              { path: ROUTES.BOOKINGS, element: <BookingsPage /> },
              { path: ROUTES.BOOKING_DETAIL, element: <BookingPage /> },
              { path: ROUTES.BOOKING_PAY, element: <PaymentPage /> },
            ],
          },
          // LSP only
          {
            element: <RoleRoute allow={LSP} />,
            children: [
              { path: ROUTES.CONTAINERS, element: <ContainersPage /> },
              { path: ROUTES.CONTAINER_NEW, element: <ContainerFormPage /> },
              { path: ROUTES.CONTAINER_EDIT, element: <ContainerFormPage /> },
              { path: ROUTES.EARNINGS, element: <EarningsPage /> },
            ],
          },
          // Admin only
          {
            element: <RoleRoute allow={ADMIN} />,
            children: [
              { path: ROUTES.ADMIN, element: <AdminOverviewPage /> },
              { path: ROUTES.ADMIN_LSPS, element: <LspsPage /> },
              { path: ROUTES.ADMIN_SHIPPERS, element: <ShippersPage /> },
              { path: ROUTES.ADMIN_CONTAINERS, element: <AdminContainersPage /> },
              { path: ROUTES.ADMIN_BOOKINGS, element: <AdminBookingsPage /> },
            ],
          },
        ],
      },
    ],
  },

  // Unknown URL
  { path: '*', element: <Navigate to={ROUTES.LANDING} replace /> },
]);
