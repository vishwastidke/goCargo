import PageContainer from '../../../components/layout/PageContainer';
import DataTable from '../../../components/data/DataTable';
import { formatDateTime } from '../../../config/formatDate';
import { useAdminShippers } from '../hooks.js';
import EmptyState from '../../../components/ui/EmptyState.jsx';
const columns = [
  {
    header: 'Company',
    accessorKey: 'companyName',
    cell: ({ row }) => (
      <div>
        <div className="text-ink">{row.original.companyName}</div>
        <div className="text-caption text-ink-muted">{row.original.email}</div>
      </div>
    ),
  },
  { header: 'Contact', accessorKey: 'contact' },
  { header: 'Bookings', accessorKey: 'bookingsCount' },
  {
    header: 'Joined',
    accessorKey: 'joinedAt',
    cell: ({ getValue }) => formatDateTime(getValue()),
  },
];

export default function ShippersPage() {
  const { data, isLoading } = useAdminShippers();

  return (
    <PageContainer size="page">
      <DataTable
        columns={columns}
        data={data ?? []}
        isLoading={isLoading}
        emptyState={<EmptyState title="No containers in this tab." />}
        pageSize={10}
      />
    </PageContainer>
  );
}
