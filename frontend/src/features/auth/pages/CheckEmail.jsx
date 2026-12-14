import { useState } from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import AuthStatusScreen from '../AuthStatusScreen.jsx';
import Button from '../../../components/ui/Button.jsx';
import Countdown from '../../../components/ui/CountDown.jsx';
import { resendVerifyEmail } from '../../auth/api/auth.api.js';
import { toast } from 'sonner';
import { AUTH_STATUS } from '../../../config/authstatusConfig.js';

const KEY = 'pendingVerification';
const COOLDOWN_MS = 60 * 1000;

function loadPending(emailFromState) {
  let saved = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY));
  } catch (err) {
    console.log(err);
  }

  if (emailFromState && saved?.email !== emailFromState) {
    saved = {
      email: emailFromState,
      resendAvailableAt: new Date(Date.now() + COOLDOWN_MS).toISOString(),
    };
    sessionStorage.setItem(KEY, JSON.stringify(saved));
  }
  return saved;
}

export default function CheckEmail() {
  const { state } = useLocation();

  const [pending, setPending] = useState(() => loadPending(state?.email));
  const [sending, setSending] = useState(false);
  const [canResend, setCanResend] = useState(() =>
    pending ? new Date(pending.resendAvailableAt) <= new Date() : false,
  );

  if (!pending?.email) return <Navigate to="/" replace />;
  async function handleResend() {
    setSending(true);
    try {
      const res = await resendVerifyEmail(pending.email);
      const next = {
        email: pending.email,
        resendAvailableAt:
          res?.data?.resendAvailableAt || new Date(Date.now() + COOLDOWN_MS).toISOString(),
      };
      sessionStorage.setItem(KEY, JSON.stringify(next));
      setPending(next);
      setCanResend(false);
      toast.success('Email sent', {
        description: 'Please check your inbox for verification email',
      });
    } catch (err) {
      toast.error('Could not resend. Try again shortly.', err);
    } finally {
      setSending(false);
    }
  }
  return (
    <AuthStatusScreen status={AUTH_STATUS.EMAIL_SENT} summary={pending.email}>
      <div className="mt-4 flex flex-col items-center gap-2 text-small text-ink-muted">
        {canResend || !pending?.resendAvailableAt ? (
          <Button variant="secondary" size="sm" loading={sending} onClick={handleResend}>
            Resend email
          </Button>
        ) : (
          <span>
            Resend available in{' '}
            <Countdown
              until={pending.resendAvailableAt}
              onExpire={() => setCanResend(true)}
              className="text-small text-ink-muted"
            />
          </span>
        )}
        <Link to="/" className="text-accent-ink">
          Wrong email? Sign up again
        </Link>
      </div>
    </AuthStatusScreen>
  );
}
