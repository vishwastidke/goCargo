import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { useNavigate } from 'react-router-dom';
import { fetchEarnings } from '../api/earnings.api';
import PageContainer from '../../../components/layout/PageContainer';
import StatTitle from '../../../components/data/StatTile.jsx';
import DataTable from '../../../components/data/DataTable';
import Alert from '../../../components/ui/Alert';
import EmptyState from '../../../components/ui/EmptyState';
import Card from '../../../components/ui/Card.jsx';
import { formatMoney } from '../../../config/money.js';
import { formatDateTime } from '../../../config/formatDate.js';
import { formatRef } from '../../../config/formatRef.js';

const col = createColumnHelper();

export default function EarningsPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['earnings'],
    queryFn: fetchEarnings,
  });

  const columns = useMemo(
    () => [
      col.accessor('containerId', {
        header: 'Container',
        cell: (c) => formatRef('container', c.getValue()), // same shortened id as the containers table
      }),
      col.display({
        id: 'route',
        header: 'Route',
        cell: (c) => `${c.row.original.originTerminal} → ${c.row.original.destinationTerminal}`,
      }),
      col.accessor('departureAt', { header: 'Departs', cell: (c) => formatDateTime(c.getValue()) }),
      col.accessor('deliveredCount', { header: 'Delivered' }),
      col.accessor('gross', { header: 'Earned', cell: (c) => formatMoney(c.getValue()) }),
      col.accessor('commission', { header: 'Commission', cell: (c) => formatMoney(c.getValue()) }),
      col.accessor('payout', { header: 'Payout', cell: (c) => formatMoney(c.getValue()) }),
      col.display({
        id: 'upcoming',
        header: 'Upcoming',
        cell: (c) => {
          const { upcomingCount, upcomingGross } = c.row.original;
          return upcomingCount > 0 ? `${formatMoney(upcomingGross)} (${upcomingCount})` : '-';
        },
      }),
    ],
    [],
  );

  if (isLoading) {
    return (
      <PageContainer size="page">
        <p>Loading...</p>
      </PageContainer>
    );
  }

  if (isError) {
    return (
      <PageContainer size="page">
        <Alert tone="danger">Could not load earnings. Please try again.</Alert>
      </PageContainer>
    );
  }

  const { summary, items } = data;

  return (
    <PageContainer size="page">
      <div className="grid grid-cols-4 gap-3 mt-5 mb-5">
        <StatTitle label="Net payout" value={formatMoney(summary.netPayout)} />
        <StatTitle label="Gross earned" value={formatMoney(summary.grossEarned)} />
        <StatTitle
          label={`Commission (${summary.commissionPercent}%)`}
          value={formatMoney(summary.commissionTotal)}
        />
        <StatTitle
          label={`Upcoming (${summary.upcomingCount} paid, not delivered)`}
          value={formatMoney(summary.upcomingGross)}
        />
      </div>
      <Card title={'Container wise breakup'}>
        <DataTable
          columns={columns}
          data={items}
          pageSize={10}
          onRowClick={(row) => navigate(`/app/containers/${row.containerId}/edit`)}
          emptyState={
            <EmptyState message="No paid bookings yet. Earnings appear here once shippers confirm bookings on your containers." />
          }
        />
      </Card>
    </PageContainer>
  );
}
