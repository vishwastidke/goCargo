import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ROUTES } from '../constants/routes';
import { useDispatch } from 'react-redux';
import { fetchCurrentUser } from '../features/auth/api/auth.api';
import { useEffect, useState } from 'react';
import { selectUser, selectInitializing, fetchUser } from '../store/AuthSlice';
import { useRef } from 'react';
export default function ProtectedRoute() {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const initializing = useSelector(selectInitializing);
  const asked = useRef(false); // stops the double call in development (StrictMode)

  useEffect(() => {
    if (user || !initializing || asked.current) return;
    asked.current = true;
    dispatch(fetchUser());
  }, [user, initializing, dispatch]);

  if (!user && initializing) {
    return <div className="p-6 text-body text-ink-muted">Loading…</div>; // swap for a Skeleton later
  }

  if (!user) return <Navigate to={ROUTES.LANDING} replace />;
  return <Outlet />;
}
