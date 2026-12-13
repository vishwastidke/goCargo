import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import PageContainer from '../../../components/layout/PageContainer';
import DataTable from '../../../components/data/DataTable';
import StatusPill from '../../../components/ui/StatusPill';
import { formatRef } from '../../../config/formatRef.js';
import { formatMoney, shortId } from '../../../config/money.js';
import { useAdminBookings } from '../hooks.js';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Tabs from '../../../components/ui/Tabs.jsx';

const columns = [
  {
    header: 'Booking',
    accessorKey: 'id',
    cell: ({ getValue }) => {
      const id = getValue();
      return formatRef('booking', id);
    },
  },
  { header: 'Shipper', accessorKey: 'shipperCompany' },
  { header: 'LSP', accessorKey: 'lspCompany' },
  {
    header: 'Route',
    id: 'route',
    cell: ({ row }) => `${row.original.originTerminal} to ${row.original.destinationTerminal}`,
  },
  {
    header: 'Amount',
    accessorKey: 'totalAmount',
    cell: ({ getValue }) => formatMoney(getValue()),
  },
  {
    header: 'Status',
    accessorKey: 'status',
    cell: ({ getValue }) => <StatusPill status={getValue()?.toString().toUpperCase()} />,
  },
];

const TABS = [
  { value: null, label: 'All' },
  { value: 'held', label: 'Held' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'expired', label: 'Expired' },
];

export default function AdminBookingsPage() {
  const navigate = useNavigate();
  const { data, isLoading } = useAdminBookings();

  const [status, setStatus] = useState(null); // null = show all
  const [tab, setTab] = useState('HELD');

  const rows = status ? (data ?? []).filter((b) => b.status === status) : (data ?? []);
  //const rows = useMemo(() => (data ?? []).filter(TAB_FILTERS[tab]), [data, tab]);

  const handleTabChange = (value) => {
    setTab(value);
    setStatus(value);
  };
  return (
    <PageContainer size="page">
      <Tabs tabs={TABS} value={tab} onChange={handleTabChange} />
      <DataTable
        columns={columns}
        data={rows}
        isLoading={isLoading}
        onRowClick={(row) => navigate(`/app/bookings/${row.id}`)}
        emptyState={<EmptyState title="No bookings" message="Nothing matches this filter." />}
        pageSize={10}
      />
    </PageContainer>
  );
}
