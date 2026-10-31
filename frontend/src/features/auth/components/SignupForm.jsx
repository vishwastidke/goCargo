import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { getApiError } from '../../../config/errors';
import FormField from '../../../components/ui/FormField';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';
import Alert from '../../../components/ui/Alert';
import Select from '../../../components/ui/Select';
import TextArea from '../../../components/ui/TextArea';
import { BrandHeader } from '../../../components/layout/BrandHeader';
import { registerFullAccount } from '../api/auth.api';
export default function SignupForm({ onSwitch }) {
  const navigate = useNavigate();
  const [authError, setAuthError] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      role: '',
      name: '',
      email: '',
      password: '',
      companyName: '',
      companyAddress: '',
      contact: '',
    },
  });

  const onSubmit = async ({ ...data }) => {
    console.log('signupfrom:', data);
    console.log('clicked');
    setAuthError(null);
    try {
      await registerFullAccount(data);
      // email is passed along so the next page can offer "resend"
      navigate('/verify-email/sent', { state: { email: data.email }, replace: true });
    } catch (err) {
      setAuthError(getApiError(err));
      console.log(err.code, err.message, err.response, err.config?.url);
    }
  };

  return (
    <div className="w-full max-w-2xl max-h-[90vh] rounded-card border border-line bg-surface p-6 shadow-float  overflow-y-auto">
      <BrandHeader title="Sign up" />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4 w-full">
        {authError && <Alert tone={authError.tone}>{authError.message}</Alert>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
          <FormField label="I am a" error={errors.role?.message} className="w-full">
            <Select
              className="w-full"
              {...register('role', { required: 'Please choose your role' })}
            >
              <option value="">Select role</option>
              <option value="SHIPPER">Shipper (I want to book space)</option>
              <option value="LSP">Consolidator (I list container space)</option>
            </Select>
          </FormField>

          <FormField label="Full name" error={errors.name?.message} className="w-full">
            <Input
              className="w-full"
              autoComplete="name"
              autoFocus
              {...register('name', {
                required: 'Name is required',
                setValueAs: (v) => v.trim(),
              })}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
          <FormField label="Email" error={errors.email?.message} className="w-full">
            <Input
              className="w-full"
              type="email"
              autoComplete="email"
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
              })}
            />
          </FormField>

          <FormField label="Password" error={errors.password?.message} className="w-full">
            <Input
              className="w-full"
              type="password"
              autoComplete="new-password"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 8, message: 'Use at least 8 characters' },
              })}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
          <FormField label="Company name" error={errors.companyName?.message} className="w-full">
            <Input
              className="w-full"
              autoComplete="organization"
              {...register('companyName', {
                required: 'Company name is required',
                setValueAs: (v) => v.trim(),
              })}
            />
          </FormField>

          <FormField label="Contact number" error={errors.contact?.message} className="w-full">
            <Input
              className="w-full"
              type="tel"
              autoComplete="tel"
              {...register('contact', {
                required: 'Contact number is required',
                pattern: { value: /^[0-9+\-\s]{10,15}$/, message: 'Enter a valid phone number' },
              })}
            />
          </FormField>
        </div>

        <FormField
          label="Company address"
          error={errors.companyAddress?.message}
          className="w-full"
        >
          <TextArea
            className="w-full"
            rows={2}
            {...register('companyAddress', {
              required: 'Company address is required',
              setValueAs: (v) => v.trim(),
            })}
          />
        </FormField>

        <Button type="submit" loading={isSubmitting} className="w-full">
          Create account
        </Button>
        <p className="text-body text-ink-muted text-center">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onSwitch}
            className="text-center text-body text-accent-ink  cursor-pointer hover:underline underline-offset-4 decoration-accent/60 transition"
          >
            Log in
          </button>
        </p>
      </form>
    </div>
  );
}
