import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { confirmDelivery } from '../../features/bookings/api/bookings.api.js';
import { getApiError } from '../../config/getDeliveryCodeError.js';
import { formatDateTime } from '../../config/bookingUiStatus.js';
import Button from '../ui/Button.jsx';
import Input from '../ui/Input.jsx';
import FormField from '../ui/FormField.jsx';
import Alert from '../ui/Alert.jsx';
import { toast } from 'sonner';

export default function DeliveryCodeBox({ booking }) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [error, setError] = useState(null); // { code, text }

  // Lock time from the server, so a page refresh keeps the lock
  const [lockedUntil, setLockedUntil] = useState(booking.codeLockedUntil ?? null);
  const isLocked = lockedUntil && new Date(lockedUntil) > new Date();
  const mutation = useMutation({
    mutationFn: () => confirmDelivery(booking.id, code.trim()),
    onSuccess: () => {
      toast.success('Delivered');
      queryClient.invalidateQueries({ queryKey: ['booking', booking.id] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
    onError: (err) => {
      const { code: errCode, details, message } = getApiError(err);

      if (errCode === 'CODE_WRONG') {
        const left = details.triesLeft;
        setError({
          code: errCode,
          text: `Wrong code. ${left} ${left === 1 ? 'try' : 'tries'} left.`,
        });
      } else if (errCode === 'CODE_LOCKED') {
        setLockedUntil(details.unlockAt);
        setError(null);
      } else if (errCode === 'CODE_NOT_READY' || errCode === 'INVALID_STATE') {
        // State changed under us: reload and let the page show the right card
        queryClient.invalidateQueries({ queryKey: ['booking', booking.id] });
        setError({ code: errCode, text: message });
      } else if (errCode === 'VALIDATION_ERROR') {
        setError({ code: errCode, text: 'Enter the 6-digit code.' });
      } else {
        setError({ code: errCode, text: message });
      }
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isLocked || mutation.isPending) return;
    setError(null);
    mutation.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {isLocked && (
        <Alert tone="danger">
          Too many wrong tries. Try again at {formatDateTime(lockedUntil)}.
        </Alert>
      )}

      <FormField
        label="Delivery code"
        hint="Ask the receiver for the 6-digit code at handover."
        error={!isLocked ? error?.text : undefined}
      >
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="000000"
          disabled={isLocked || mutation.isPending}
        />
      </FormField>

      <Button type="submit" loading={mutation.isPending} disabled={isLocked || code.length !== 6}>
        Confirm delivery
      </Button>
    </form>
  );
}
