import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { login } from '../../../store/AuthSlice';
import { getHomePath } from '../../../config/roleHome';
import { ACCOUNT_STATUS_CODES } from '../../../config/accountStatus';
import { getApiError } from '../../../config/errors';
import FormField from '../../../components/ui/FormField';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';
import Alert from '../../../components/ui/Alert';
import { BrandHeader } from '../../../components/layout/BrandHeader';
import { resendVerifyEmail } from '../api/auth.api';
import { toast } from 'sonner';

export default function LoginForm({ onSwitch }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [authError, setAuthError] = useState(null);
  const [resendMessage, setResendMessage] = useState('');
  const [resending, setResending] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { email: '', password: '' } });

  const onSubmit = async (data) => {
    console.log(data);
    setAuthError(null);
    setResendMessage('');

    try {
      const userData = await dispatch(login(data)).unwrap();
      console.log(userData);
      navigate(getHomePath(userData), { replace: true });
    } catch (err) {
      const code = err?.code;
      console.log('login: navigating with reason', code);
      if (ACCOUNT_STATUS_CODES.includes(code)) {
        navigate(
          `/account-status?/reason=${code}`,
          { state: { errCode: code } },
          { replace: true },
        );
        return;
      }
      setAuthError({ ...getApiError(err), code });
    }
  };

  const handleResend = async () => {
    console.log('clciked');

    const email = getValues('email');
    console.log(email);
    if (!email) return;

    setResending(true);
    try {
      await resendVerifyEmail(email);
      toast.success('Verification email sent', { description: 'Please check your inbox' });
      //setResendMessage('Verification email sent. Please check your inbox.')
    } catch (err) {
      setAuthError(getApiError(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <div className="rounded-card border border-line p-8">
        <BrandHeader title="Log in" />
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3">
          {authError && (
            <Alert tone={authError.tone}>
              {authError.message}
              {authError.code === 'EMAIL_NOT_VERIFIED' && (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="ml-1 text-accent-ink"
                >
                  {resending ? 'Sending...' : 'Resend email'}
                </button>
              )}
            </Alert>
          )}

          {resendMessage && <Alert tone="success">{resendMessage}</Alert>}

          <FormField label="Email" error={errors.email?.message}>
            <Input
              type="email"
              autoComplete="email"
              autoFocus
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
              })}
            />
          </FormField>

          <FormField label="Password" error={errors.password?.message}>
            <Input
              type="password"
              autoComplete="current-password"
              {...register('password', { required: 'Password is required' })}
            />
          </FormField>

          <Button type="submit" loading={isSubmitting} className="w-full">
            Log in
          </Button>

          <p className="text-body text-ink-muted text-center">
            New here?{' '}
            <button
              type="button"
              onClick={onSwitch}
              className="text-accent-ink cursor-pointer hover:underline underline-offset-4 decoration-accent/60 transition"
            >
              Create an account
            </button>
          </p>
        </form>
      </div>
    </>
  );
}
