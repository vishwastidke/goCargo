import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { getHomePath, getRole } from '../config/roleHome';

export default function RoleRoute({ allow }) {
  const user = useSelector((s) => s.auth.user);
  if (!allow.includes(getRole(user))) return <Navigate to={getHomePath(user)} replace />;
  return <Outlet />;
}
