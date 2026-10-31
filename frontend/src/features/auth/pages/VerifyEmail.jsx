import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AuthStatusScreen from '../AuthStatusScreen.jsx';
import { ACCOUNT_STATUS } from '../../../config/accountStatus.js';
import { verifyEmail, resendVerifyEmail } from '../api/auth.api.js';
import { toast } from 'sonner';
export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const called = useRef(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (called.current) return;
    called.current = true;

    if (!token) {
      setStatus(ACCOUNT_STATUS.LINK_INVALID);
      return;
    }
    verifyEmail(token)
      .then(() => {
        sessionStorage.removeItem('pendingVerification');
        setStatus(ACCOUNT_STATUS.EMAIL_VERIFIED);
      })
      .catch((err) => {
        const code = err?.response?.data?.code;
        setStatus(ACCOUNT_STATUS[code] ?? ACCOUNT_STATUS.UNKNOWN_ERROR);
      });
  }, [token]);

  async function handleResend() {
    let email = null;
    try {
      email = JSON.parse(sessionStorage.getItem('pendingVerification'))?.email;
    } catch {}

    if (!email) {
      navigate('/?login=1');
      return;
    }
    try {
      await resendVerifyEmail(email);
      toast.success('New link sent');
      navigate('/verify-email/sent', { replace: true });
    } catch {
      toast.error('Could not resend. Try again shortly.');
    }
  }
  console.log('verifymailst:', status);
  return <AuthStatusScreen status={status} onResend={handleResend} />;
}
