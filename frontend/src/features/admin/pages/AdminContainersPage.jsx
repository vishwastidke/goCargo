import PageContainer from '../../../components/layout/PageContainer';
import DataTable from '../../../components/data/DataTable';
import StatusPill from '../../../components/ui/StatusPill';
import { formatDateTime } from '../../../config/formatDate.js';
import { formatRef } from '../../../config/formatRef.js';
import { useAdminContainers } from '../hooks.js';

const columns = [
  {
    header: 'Container',
    accessorKey: 'id',
    cell: ({ getValue }) => {
      const id = getValue();
      return formatRef('container', id);
    },
  },
  { header: 'LSP', accessorKey: 'lspCompany' },
  {
    header: 'Route',
    id: 'route',
    cell: ({ row }) => `${row.original.originTerminal} to ${row.original.destinationTerminal}`,
  },
  {
    header: 'Departs',
    accessorKey: 'departureAt',
    cell: ({ getValue }) => formatDateTime(getValue()),
  },
  {
    header: 'Free / total CBM',
    id: 'cbm',
    cell: ({ row }) => `${row.original.availableCbm} / ${row.original.totalCbm}`,
  },
  { header: 'Bookings', accessorKey: 'bookingsCount' },
  {
    header: 'Status',
    accessorKey: 'isActive',
    cell: ({ getValue }) => <StatusPill status={getValue() ? 'ACTIVE' : 'INACTIVE'} />,
  },
];

export default function AdminContainersPage() {
  const { data, isLoading } = useAdminContainers();

  return (
    <PageContainer size="page">
      <DataTable
        columns={columns}
        data={data ?? []}
        isLoading={isLoading}
        emptyState={{
          title: 'No containers yet',
          message: 'Containers appear once an LSP lists one.',
        }}
        pageSize={10}
      />
    </PageContainer>
  );
}
