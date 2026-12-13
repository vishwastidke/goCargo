import PageContainer from '../../../components/layout/PageContainer';
import Card from '../../../components/ui/Card';
import StatTile from '../../../components/data/StatTile';
import Alert from '../../../components/ui/Alert';
import LspTable from '../LspTable';
import { useAdminOverview } from '../hooks';
import EmptyState from '../../../components/ui/EmptyState';

export default function AdminOverviewPage() {
  const { data, isLoading, isError } = useAdminOverview();

  if (isError) {
    return (
      <PageContainer size="page">
        <Alert tone="danger">Could not load the overview. Please refresh.</Alert>
      </PageContainer>
    );
  }

  const stats = data?.stats;

  const tiles = [
    { label: 'Pending LSPs', value: stats?.pendingLsps },
    { label: 'Approved LSPs', value: stats?.approvedLsps },
    { label: 'Shippers', value: stats?.shippers },
    { label: 'Active containers', value: stats?.activeContainers },
    { label: 'Bookings', value: stats?.bookings },
  ];

  return (
    <PageContainer size="page">
      <div className="grid grid-cols-5 gap-3 mt-5">
        {tiles.map((tile) =>
          isLoading ? (
            <p>Loading...</p>
          ) : (
            <StatTile key={tile.label} label={tile.label} value={tile.value} />
          ),
        )}
      </div>
      <div className="flex flex-col items-center justify-center p-8 text-center">
        <h3 className="text-heading "></h3>
        <p className="mt-1 text-body "></p>
      </div>
      <Card title="LSPs waiting for approval" className="mt-3">
        <LspTable
          data={data?.pendingLsps}
          isLoading={isLoading}
          emptyState={<EmptyState title="No LSPs waiting for approval" />}
        />
      </Card>
    </PageContainer>
  );
}
