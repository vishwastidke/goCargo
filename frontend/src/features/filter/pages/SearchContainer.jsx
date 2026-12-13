import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import PageContainer from '../../../components/layout/PageContainer';
import Card from '../../../components/ui/Card';
import FormField from '../../../components/ui/FormField';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';
import EmptyState from '../../../components/ui/EmptyState';
import DataTable from '../../../components/data/DataTable';
import { CARGO_CATEGORIES } from '../../../config/cargoCategories.js';

import { searchSchema, cleanParams } from '../searchSchema.js';
import { getFindColumns } from './SearchColumns.jsx';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { searchContainers } from '../api/filter.api.js';
import { getTerminals } from '../../containers/api/containers.api.js';

const LIMIT = 10;
const FIELDS = [
  'origin',
  'destination',
  'readyBy',
  'category',
  'length',
  'width',
  'height',
  'weight',
];

export default function SearchContainer() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const useContainerSearch = (params, enabled) => {
    return useQuery({
      queryKey: ['container-search', params],
      queryFn: () => searchContainers(params),
      enabled,
      placeholderData: keepPreviousData,
    });
  };
  const terminalsQuery = useQuery({
    queryKey: ['terminals'],
    queryFn: getTerminals,
    staleTime: Infinity,
  });

  const terminalOptions = (terminalsQuery.data ?? []).map((t) => ({
    value: t.name,
    label: t.name,
  }));
  // URL is the single source of truth
  const urlValues = useMemo(
    () => Object.fromEntries(FIELDS.map((f) => [f, searchParams.get(f) ?? ''])),
    [searchParams],
  );
  //const page = Number(searchParams.get("page") ?? 1);
  const page = Math.max(1, parseInt(searchParams.get('page'), 10) || 1);
  const hasSearched = searchParams.has('page');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(searchSchema),
    values: urlValues, // form follows the URL (back button, shared link)
  });

  const apiParams = useMemo(
    () => ({ ...cleanParams(urlValues), page, limit: LIMIT }),
    [urlValues, page],
  );

  const { data, isLoading, isFetching, isError } = useContainerSearch(apiParams, hasSearched);
  const onSearch = (values) => {
    setSearchParams({ ...cleanParams(values), page: 1, limit: LIMIT });
  };

  const onClear = () => {
    reset(Object.fromEntries(FIELDS.map((f) => [f, ''])));
    setSearchParams({});
  };

  const goToPage = (nextPage) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('page', String(nextPage));
        return next;
      },
      { replace: false }, // keeps Back working
    );
  };

  // carry cargo size to the booking form so it can pre-fill
  const onBook = (containerId) => {
    const cargo = new URLSearchParams(cleanParams(urlValues));
    navigate(`/app/book/${containerId}?${cargo.toString()}`);
  };

  const columns = useMemo(() => getFindColumns(onBook), [urlValues]); // eslint-disable-line

  return (
    <PageContainer size="page">
      <div className="flex flex-col gap-3">
        <Card title="Find container space">
          <form onSubmit={handleSubmit(onSearch)} noValidate className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <FormField label="Origin" error={errors.origin?.message}>
                <Select placeholder="Select terminal" {...register('origin')}>
                  {terminalOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Destination" error={errors.destination?.message}>
                <Select placeholder="Select terminal" {...register('destination')}>
                  {terminalOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Cargo ready by" error={errors.readyBy?.message}>
                <Input type="date" {...register('readyBy')} />
              </FormField>
              <FormField label="Cargo category" error={errors.category?.message}>
                <Select {...register('category')}>
                  <option value="">Any</option>
                  {CARGO_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <FormField label="Length (m)" error={errors.length?.message}>
                <Input type="number" min="0" step="any" {...register('length')} />
              </FormField>
              <FormField label="Width (m)" error={errors.width?.message}>
                <Input type="number" min="0" step="any" {...register('width')} />
              </FormField>
              <FormField label="Height (m)" error={errors.height?.message}>
                <Input type="number" min="0" step="any" {...register('height')} />
              </FormField>
              <FormField label="Weight (kg)" error={errors.weight?.message}>
                <Input type="number" min="0" step="any" {...register('weight')} />
              </FormField>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={onClear}>
                Clear
              </Button>
              <Button type="submit" loading={isFetching}>
                Search
              </Button>
            </div>
          </form>
        </Card>

        {hasSearched && (
          <Card>
            {isError ? (
              <p className="text-body text-danger-ink">Could not load results. Please try again.</p>
            ) : (
              <>
                <DataTable
                  columns={columns}
                  data={data?.items ?? []}
                  isLoading={isLoading}
                  total={data?.total ?? 0}
                  page={page}
                  pageSize={LIMIT}
                  onPageChange={goToPage}
                  emptyState={
                    <EmptyState
                      title="No containers match"
                      message="Try a different date, route or smaller cargo size."
                    />
                  }
                />
              </>
            )}
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
