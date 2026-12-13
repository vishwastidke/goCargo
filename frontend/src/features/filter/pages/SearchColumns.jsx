import { createColumnHelper } from '@tanstack/react-table';
import Button from '../../../components/ui/Button';
import { formatRef } from '../../../config/formatRef';
const col = createColumnHelper();

const fmtDate = (v) => new Date(v).toLocaleDateString('en-IN', { dateStyle: 'medium' });
const fmtTime = (v) => new Date(v).toLocaleTimeString('en-IN', { timeStyle: 'short' });
const fmtRupee = (v) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(v));

const DateTimeCell = ({ value }) => (
  <div>
    <div>{fmtDate(value)}</div>
    <div className="text-caption text-ink-muted">{fmtTime(value)}</div>
  </div>
);

export const getFindColumns = (onBook) => [
  col.accessor('lspCompanyName', { header: 'LSP' }),
  col.accessor((r) => r.containerNumber ?? formatRef('container', r.id), {
    id: 'container',
    header: 'Container',
  }),
  col.accessor('cutoffAt', {
    header: 'Cut-off',
    cell: (c) => <DateTimeCell value={c.getValue()} />,
  }),
  col.accessor('departureAt', {
    header: 'Departure',
    cell: (c) => <DateTimeCell value={c.getValue()} />,
  }),
  col.accessor('pricePerCbm', {
    header: 'Rate per CBM',
    cell: (c) => fmtRupee(c.getValue()),
  }),
  col.display({
    id: 'book',
    header: '',
    cell: ({ row }) => (
      <Button size="sm" onClick={() => onBook(row.original.id)}>
        Book
      </Button>
    ),
  }),
];
