import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageContainer from '../../../components/layout/PageContainer.jsx';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import EmptyState from '../../../components/ui/EmptyState';
import Tabs from '../../../components/ui/Tabs';
import DataTable from '../../../components/data/DataTable';
import { useBookings } from '../useBooking.js';
import { shipperBookingColumns, lspBookingColumns } from '../columns';
import { bookingPath } from '../../../constants/routes.js';
import { useSelector } from 'react-redux';
const TABS = [
  { value: 'progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'all', label: 'All' },
];

const TAB_FILTERS = {
  progress: (r) =>
    ['HELD', 'CONFIRMED', 'CARGOVERIFIED', 'INTRANSIT'].includes(r.status?.toUpperCase()),
  completed: (r) => ['DELIVERED'].includes(r.status?.toUpperCase()),
  all: () => true,
};
const EMPTY_TEXT = {
  SHIPPER: {
    progress: 'No bookings in progress. Find space on a container to book.',
    completed: 'No delivered bookings yet.',
    all: 'Find space on a container to make your first booking.',
  },
  LSP: {
    progress: 'No active bookings on your containers yet.',
    completed: 'No delivered bookings yet.',
    all: 'Bookings will appear here once shippers book your containers.',
  },
};

export default function BookingsPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('progress');
  const { data, isPending, isError } = useBookings();
  const user = useSelector((s) => s.auth?.user?.data);

  const isShipper = user?.role === 'SHIPPER';
  const bookingColumns = isShipper ? shipperBookingColumns : lspBookingColumns;

  const rows = useMemo(() => (data ?? []).filter(TAB_FILTERS[tab] ?? (() => true)), [data, tab]);

  const emptyMessage = EMPTY_TEXT[isShipper ? 'SHIPPER' : 'LSP'][tab] ?? 'No bookings here yet.';

  return (
    <PageContainer size="page">
      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {isError ? (
        <Alert tone="danger">Could not load your bookings. Please try again.</Alert>
      ) : (
        <DataTable
          key={tab}
          columns={bookingColumns}
          data={rows}
          isLoading={isPending}
          getRowId={(row) => row.id}
          pageSize={10}
          onRowClick={(row) => navigate(bookingPath(row.id))}
          emptyState={<EmptyState title="No bookings here yet" message={emptyMessage} />}
        />
      )}
    </PageContainer>
  );
}
