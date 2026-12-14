import { Navigate, useLocation } from 'react-router-dom';
import AuthStatusScreen from '../AuthStatusScreen.jsx';
import { ACCOUNT_STATUS, ACCOUNT_STATUS_CODES } from '../../../config/accountStatus.js';

export default function ApprovalStatus() {
  const location = useLocation();

  const { state } = useLocation();
  const reason = state?.errCode;

  if (!ACCOUNT_STATUS_CODES.includes(reason)) return <Navigate to="/" replace />;

  return <AuthStatusScreen status={ACCOUNT_STATUS[reason]} />;
}
