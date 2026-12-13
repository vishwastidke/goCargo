import { useState, useEffect } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import PageContainer from '../../../components/layout/PageContainer';
import Tabs from '../../../components/ui/Tabs';
import DataTable from '../../../components/data/DataTable';
import { useNavigate } from 'react-router-dom';
import { containerColumns } from './ContainerColumns';
import EmptyState from '../../../components/ui/EmptyState';
import { getMyContainers, getContainerById } from '../api/containers.api';
const TABS = [
  { value: 'active', label: 'Active' },
  { value: 'departed', label: 'Departed' },
  { value: 'inactive', label: 'Inactive' },
];

export default function ContainersPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('active');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['my-containers', tab, page],
    queryFn: () => getMyContainers({ tab, page, limit: 10 }),
    placeholderData: keepPreviousData, // keeps old rows visible while the next page loads
  });

  const handleTabChange = (value) => {
    setTab(value);
    setPage(1);
  };
  useEffect(() => {
    if (!data) return;
    const lastPage = Math.max(1, Math.ceil(data.total / 10));
    if (page > lastPage) setPage(lastPage);
  }, [data, page]);
  return (
    <>
      <PageContainer size="page">
        <Tabs tabs={TABS} value={tab} onChange={handleTabChange} />
        <DataTable
          columns={containerColumns}
          data={data?.items ?? []}
          isLoading={isLoading}
          total={data?.total ?? 0}
          page={data?.page}
          pageSize={10}
          onPageChange={setPage}
          onRowClick={(row) => {
            navigate(`/app/containers/${row.id}/edit`);
          }}
          emptyState={<EmptyState title="No containers in this tab." />}
        />
      </PageContainer>
    </>
  );
}
