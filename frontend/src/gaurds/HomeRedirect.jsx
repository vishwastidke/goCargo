import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { getHomePath } from '../config/roleHome';

export default function HomeRedirect() {
  const user = useSelector((s) => s.auth.user);
  return <Navigate to={getHomePath(user)} replace />;
}
