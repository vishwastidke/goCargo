import { Link, useNavigate, useParams, Navigate } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { IconClockOff } from '@tabler/icons-react';

import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button.jsx';
import Alert from '../../../components/ui/Alert.jsx';
import Countdown from '../../../components/ui/CountDown.jsx';
import DetailsList from '../../../components/data/DetailsList.jsx';
import StateCard from '../../../components/data/StateCard.jsx';
import PageContainer from '../../../components/layout/PageContainer.jsx';
import { toast } from 'sonner';

import { getBooking, payBooking } from '../api/bookings.api.js';
import { bookingPath } from '../../../constants/routes.js';
import { formatRef } from '../../../config/formatRef.js';
const FAKE_PROCESSING_MS = 1500;

export default function PaymentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [processing, setProcessing] = useState(false);
  const [expired, setExpired] = useState(false);

  const { data, isLoading, dataUpdatedAt, refetch } = useQuery({
    queryKey: ['booking', id],
    queryFn: () => getBooking(id),
  });

  const booking = data?.booking;
  const secondsRemaining = data?.secondsRemaining;
  // Countdown target built from the server's seconds remaining,
  // so a wrong computer clock cannot change the timer.
  const until = useMemo(() => {
    if (!secondsRemaining && secondsRemaining !== 0) return null;
    return Date.now() + secondsRemaining * 1000;
  }, [dataUpdatedAt]);

  const payMutation = useMutation({
    mutationFn: async () => {
      setProcessing(true);
      await new Promise((r) => setTimeout(r, FAKE_PROCESSING_MS)); // fake processing
      return payBooking(id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['booking', id] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('Paid');
      navigate(`/app/bookings/${id}`, { replace: true });
    },
    onError: (err) => {
      setProcessing(false);
      if (err.code === 'HOLD_EXPIRED') setExpired(true);
      else if (err.code === 'INVALID_STATE') navigate(`/app/bookings/${id}`, { replace: true });
      else toast.error(err.message || 'Payment failed. Please try again.');
    },
  });

  if (isLoading)
    return (
      <PageContainer size="form">
        <p>Loading...</p>
      </PageContainer>
    );

  // Not HELD (already paid, expired, delivered...) -> go to the booking page
  const isHeld = booking?.status?.toUpperCase() === 'HELD';
  if (booking && !isHeld && !expired) {
    return <Navigate to={`/app/bookings/${id}`} replace />;
  }

  if (expired) {
    return (
      <PageContainer size="form">
        <StateCard
          tone="danger"
          icon={IconClockOff}
          title="Time's up, your reservation ended"
          message="The space was released. You can book again with the same details."
          action={{ label: 'Book again', onClick: () => navigate(`/app/bookings/${id}`) }}
        />
      </PageContainer>
    );
  }

  const rows = [
    { label: 'Booking', value: formatRef('booking', booking?.id) },
    {
      label: 'Route',
      value: `${booking?.container?.originTerminal} → ${booking?.container?.destinationTerminal}`,
    },
    { label: 'Booked CBM', value: booking?.bookedCbm },
    { label: 'Rate per CBM', value: `₹${booking?.ratePerCbm}` },
  ];

  return (
    <PageContainer size="form">
      <Card title="Payment">
        <div className="flex flex-col gap-3 items-center">
          {until && (
            <Alert tone="warning">
              Complete payment within <Countdown until={until} onExpire={() => refetch()} />
            </Alert>
          )}

          <DetailsList rows={rows} total={{ label: 'Total', value: `₹${booking?.totalAmount}` }} />

          <p className="text-caption text-ink-muted">Test payment, no real money.</p>

          <Button
            variant="primary"
            loading={processing}
            disabled={processing}
            onClick={() => payMutation.mutate()}
          >
            {processing ? 'Processing...' : `Pay ₹${booking?.totalAmount}`}
          </Button>
        </div>
      </Card>
    </PageContainer>
  );
}
