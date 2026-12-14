import { useState, React } from 'react';
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  flexRender,
} from '@tanstack/react-table';

import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
} from '@tabler/icons-react';
import Button from '../ui/Button';
import ChipGroup from '../ui/ChipGroup';
import EmptyState from '../ui/EmptyState';

const EMPTY = [];

const defaultColumn = {
  filterFn: 'equalsString',
};

export default function DataTable({
  columns,
  data = EMPTY,
  isLoading = false,
  pageSize = 10,
  total,
  page = 1,
  onPageChange,
  filters,
  onRowClick,
  getRowId,
  initialSorting = [],
  emptyState,
  bordered = true,
  ariaLabel = 'Data table',
  className = '',
}) {
  const [sorting, setSorting] = useState(initialSorting);
  const serverMode = typeof onPageChange === 'function';

  const table = useReactTable({
    data,
    columns,
    defaultColumn,
    getRowId,
    state: {
      sorting,
      ...(serverMode && { pagination: { pageIndex: page - 1, pageSize } }),
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
    ...(serverMode
      ? {
          manualPagination: true,
          pageCount: Math.max(1, Math.ceil((total ?? 0) / pageSize)),
          onPaginationChange: (updater) => {
            const current = { pageIndex: page - 1, pageSize };
            const next = typeof updater === 'function' ? updater(current) : updater;
            onPageChange(next.pageIndex + 1);
          },
        }
      : {
          getPaginationRowModel: getPaginationRowModel(),
          initialState: { pagination: { pageSize } },
        }),
  });

  const rows = table.getRowModel().rows;
  const totalRows = serverMode ? (total ?? 0) : table.getFilteredRowModel().rows.length;
  const { pageIndex } = table.getState().pagination;
  const from = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min((pageIndex + 1) * pageSize, totalRows);
  const columnCount = table.getVisibleLeafColumns().length;

  const handleRowClick = (event, original) => {
    if (event.target.closest('button, a, input, select, textarea, [role="button"]')) return;
    onRowClick?.(original);
  };

  const handleRowKeyDown = (event, original) => {
    if (event.key === 'Enter' && event.target === event.currentTarget) {
      onRowClick?.(original);
    }
  };

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {/* Filter chips */}
      {filters?.length > 0 && (
        <div className="flex flex-wrap items-center gap-4">
          {filters.map((filter) => {
            const column = table.getColumn(filter.id);
            if (!column) return null;
            return (
              <ChipGroup
                key={filter.id}
                options={[{ value: '', label: 'All' }, ...filter.options]}
                value={column.getFilterValue() ?? ''}
                onChange={(v) => column.setFilterValue(v || undefined)}
              />
            );
          })}
        </div>
      )}

      {/* Table */}
      <div
        className={`overflow-x-auto bg-surface ${
          bordered ? 'rounded-card border border-line' : ''
        }`}
      >
        <table
          aria-label={ariaLabel}
          aria-busy={isLoading}
          className="w-full border-collapse text-left"
        >
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-line bg-accent-soft">
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted(); // 'asc' | 'desc' | false
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : undefined
                      }
                      className={`px-3 py-2 text-small font-medium text-ink-soft ${
                        header.column.columnDef.meta?.headerClassName ?? ''
                      }`}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 rounded-control focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-line"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <span aria-hidden="true" className="flex flex-col text-ink-muted">
                            <IconChevronUp
                              size={10}
                              className={sorted === 'asc' ? 'text-ink' : ''}
                            />
                            <IconChevronDown
                              size={10}
                              className={`-mt-0.5 ${sorted === 'desc' ? 'text-ink' : ''}`}
                            />
                          </span>
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody>
            {isLoading ? (
              Array.from({ length: Math.min(pageSize, 5) }).map((_, i) => (
                <tr key={i} className="border-b border-line last:border-b-0">
                  {Array.from({ length: columnCount }).map((__, j) => (
                    <td key={j} className="px-3 py-2">
                      <div className="h-4 w-3/4 animate-pulse rounded-control bg-neutral-soft" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columnCount}>
                  {data.length === 0 ? (
                    (emptyState ?? <EmptyState title="Nothing here yet" />)
                  ) : (
                    <EmptyState title="No results" message="No rows match the selected filters." />
                  )}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? (e) => handleRowClick(e, row.original) : undefined}
                  onKeyDown={onRowClick ? (e) => handleRowKeyDown(e, row.original) : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  className={`
                    border-b border-line last:border-b-0 hover:bg-page
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-line
                    ${onRowClick ? 'cursor-pointer' : ''}
                  `}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={`px-3 py-2 text-small text-ink ${
                        cell.column.columnDef.meta?.className ?? ''
                      }`}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!isLoading && table.getPageCount() > 1 && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-caption text-ink-muted">
            Showing {from}–{to} of {totalRows}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={IconChevronLeft}
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next
              <IconChevronRight size={16} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
