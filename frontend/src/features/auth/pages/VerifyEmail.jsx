import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams, useParams } from 'react-router-dom';
import AuthStatusScreen from '../AuthStatusScreen.jsx';
import { AUTH_STATUS } from '../../../config/authstatusConfig.js';
import { verifyEmail, resendVerifyEmail, resendVerifyEmailByToken } from '../api/auth.api.js';
import { toast } from 'sonner';

export default function VerifyEmail() {
  const { verificationToken } = useParams();
  const navigate = useNavigate();
  const called = useRef(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (called.current) return;
    called.current = true;

    if (!verificationToken) {
      setStatus(AUTH_STATUS.LINK_INVALID);
      return;
    }
    verifyEmail(verificationToken)
      .then(() => {
        sessionStorage.removeItem('pendingVerification');
        setStatus(AUTH_STATUS.EMAIL_VERIFIED);
      })
      .catch((err) => {
        const code = err?.response?.data?.code;
        setStatus(AUTH_STATUS[code] ?? AUTH_STATUS.UNKNOWN_ERROR);
      });
  }, [verificationToken]);

  async function handleResend() {
    try {
      await resendVerifyEmailByToken(verificationToken);
      toast.success('New link sent');
      setStatus(AUTH_STATUS.EMAIL_SENT); // show "check your email" right here
    } catch (err) {
      const code = err?.response?.data?.code;
      if (AUTH_STATUS[code]) {
        setStatus(AUTH_STATUS[code]);
      } else {
        toast.error('Could not resend. Try again shortly.');
      }
    }
  }

  return <AuthStatusScreen status={status} onResend={handleResend} />;
}
