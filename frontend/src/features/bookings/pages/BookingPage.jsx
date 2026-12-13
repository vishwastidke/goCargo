import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Alert from '../../../components/ui/Alert';
import Card from '../../../components/ui/Card';
import StatusPill from '../../../components/ui/StatusPill';
import DetailsList from '../../../components/data/DetailsList';
import StateCard from '../../../components/data/StateCard';
import BookingBanner from '../../../components/booking/BookingBanner';
import NextStepCard from '../../../components/booking/NextStepCard';
import TransitTimeline from '../../../components/booking/TransitTimeline';
import { toast } from 'sonner';
import { useBooking, useReleaseHold } from '../useBooking.js';
import { buildBookAgainQuery } from '../../../config/bookingUiStatus.js';
import { bookFormPath, payPath, ROUTES } from '../../../constants/routes.js';
import { formatRef } from '../../../config/formatRef.js';
import { formatDateTime } from '../../../config/formatDate.js';
import { getBookingUiState } from '../../../config/bookingUiStatus.js';
import { useBookingLive } from '../../messages/useBookingLive.js';
import ChatPanel from '../../../components/booking/ChatPanel.jsx';
import { isChatOpen, isFinalStatus } from '../../../config/chat.js';
import ContainerSummary from '../../../components/ui/ContainerSummary.jsx';

function getPartyRows(b, c, role) {
  const operator = { label: 'Operator', value: c.lspCompanyName };
  const shipper = { label: 'Shipper', value: b.shipperCompanyName };

  if (role === 'SHIPPER') return [operator];
  if (role === 'LSP') return [shipper];
  return [shipper, operator]; // admin sees both
}

function buildRows(b, role) {
  const c = b.container;
  const size =
    b.cargoLength && b.cargoWidth && b.cargoHeight
      ? `${b.cargoLength} × ${b.cargoWidth} × ${b.cargoHeight} m`
      : null;
  return [
    ...getPartyRows(b, c, role),
    { label: 'Route', value: `${c.originTerminal} → ${c.destinationTerminal}` },
    {
      label: 'Container',
      value: [formatRef('container', c.id), c.containerType].filter(Boolean).join(', ') || '—',
    },
    { label: 'Departure', value: formatDateTime(c.departureAt) },
    { label: 'Estimated arrival', value: formatDateTime(c.estimatedArrivalAt) },
    {
      label: 'Cargo',
      value:
        [`${b.bookedCbm} CBM`, `${b.cargoWeightKg} kg`, b.cargoCategory]
          .filter(Boolean)
          .join(', ') || '—',
    },
    { label: 'Rate per CBM', value: `₹${b.ratePerCbm}` },
    {
      label: 'Receiver',
      value: [b.consigneeName, b.consigneeCompany].filter(Boolean).join(', ') || '—',
    },
    {
      label: 'Receiver Contact',
      value: [b.consigneePhone, b.consigneeEmail].filter(Boolean).join(', ') || '—',
    },
  ].filter(Boolean);
}

function ChatHeader({ booking, role }) {
  if (!booking) return null;

  const isShipper = role === 'SHIPPER';

  // Shipper sees the LSP, LSP sees the shipper
  const name = isShipper ? booking.lspName : booking.shipperName;
  const company = isShipper ? booking.container?.lspCompanyName : booking.shipperCompanyName;

  // Shipper sees the booking id, LSP sees the container id
  const reference = isShipper
    ? formatRef('container', booking.container.id)
    : formatRef('booking', booking.id);

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-title text-ink">{company}</p>
        <p className="truncate text-caption text-ink-muted">
          {booking?.container?.originTerminal} → {booking?.container?.destinationTerminal}
        </p>
      </div>
      <p className="truncate text-caption text-ink-muted">{reference}</p>
    </div>
  );
}

export default function BookingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const role = useSelector((s) => s.auth?.user?.data?.role);

  const { pollMs } = useBookingLive(id);

  const canChat = role !== 'ADMIN';

  const { data, isPending, isError, error, refetch, dataUpdatedAt } = useBooking(id);
  const release = useReleaseHold(id);

  if (isPending) return <p>Loading...</p>;

  if (isError) {
    if (error?.response?.status === 404) {
      return (
        <StateCard
          tone="neutral"
          icon="IconAlertCircle"
          title="Booking not found"
          message="This booking does not exist or you cannot open it."
          action={{ label: 'Back to bookings', onClick: () => navigate(ROUTES.BOOKINGS) }}
        />
      );
    }
    return <Alert tone="danger">Could not load this booking. Please try again.</Alert>;
  }

  const { booking, container, transitSteps, secondsRemaining } = data;
  const uiState = getBookingUiState(booking, transitSteps);
  const readOnly = role === 'ADMIN';

  const handleRelease = async () => {
    try {
      await release.mutateAsync();
      toast.success('Released');
    } catch {
      toast.error('Could not release the hold. Please try again.');
    }
  };

  const bookingId = booking.id;

  return (
    <div className="grid h-[calc(100vh-theme(height.topbar)-3rem)] grid-cols-booking gap-3">
      <div className="flex flex-col gap-3 ml-2">
        {role === 'LSP' ? (
          <NextStepCard booking={booking} uiState={uiState} />
        ) : (
          <BookingBanner
            booking={booking}
            transit={transitSteps}
            role={readOnly ? 'ADMIN' : 'SHIPPER'}
            secondsRemaining={secondsRemaining}
            dataUpdatedAt={dataUpdatedAt}
            onExpire={refetch}
            onPayNow={() => navigate(payPath(bookingId))}
            onRelease={handleRelease}
            releasing={release.isPending}
            onBookAgain={() =>
              navigate(bookFormPath(booking.container.id, buildBookAgainQuery(booking)))
            }
          />
        )}

        <Card
          title={`Booking ID: ${formatRef('booking', booking.id)}`}
          // adjust if Card has no action slot
          action={<StatusPill status={booking.status} />}
        >
          <DetailsList
            rows={buildRows(booking, role)}
            total={{ label: 'Total amount', value: ` ₹${booking.totalAmount}` }}
          />
        </Card>

        <Card title="Transit status">
          <TransitTimeline steps={transitSteps} bookingStatus={booking.status} />
        </Card>
      </div>

      {/* Chat column: placeholder until the chat step */}
      {canChat && (
        <ChatPanel
          bookingId={booking.id}
          readOnly={!isChatOpen(booking.status)}
          header={<ChatHeader booking={booking} role={role} />}
        />
      )}
    </div>
  );
}
