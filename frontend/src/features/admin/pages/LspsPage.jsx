import { useState } from 'react';
import PageContainer from '../../../components/layout/PageContainer';
import Tabs from '../../../components/ui/Tabs';
import LspTable from '../LspTable';
import { useAdminLsps } from '../hooks';
import EmptyState from '../../../components/ui/EmptyState';

const TABS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'ALL', label: 'All' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

export default function LspsPage() {
  const [tab, setTab] = useState('PENDING');
  const { data, isLoading } = useAdminLsps(tab === 'ALL' ? undefined : tab);

  const handleTabChange = (value) => {
    setTab(value);
  };

  return (
    <PageContainer size="page">
      <Tabs tabs={TABS} value={tab} onChange={handleTabChange} />
      <div className="mt-3">
        <LspTable
          data={data}
          isLoading={isLoading}
          emptyState={<EmptyState title="Nothing here" message="No LSPs in this tab." />}
        />
      </div>
    </PageContainer>
  );
}
