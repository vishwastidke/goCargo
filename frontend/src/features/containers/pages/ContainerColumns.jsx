import StatusPill from '../../../components/ui/StatusPill.jsx';
import { formatDateTime } from '../../../config/formatDate.js';
import { formatRef } from '../../../config/formatRef.js';

export const containerColumns = [
  {
    id: 'container',
    header: 'Container',
    accessorFn: (row) => formatRef('container', row.id),
  },
  {
    id: 'route',
    header: 'Route',
    accessorFn: (row) => `${row.originTerminal} → ${row.destinationTerminal}`,
  },
  {
    id: 'cutoff',
    header: 'Cut-off',
    accessorFn: (row) => row.cutoffAt,
    cell: ({ getValue }) => formatDateTime(getValue()),
  },
  {
    id: 'departure',
    header: 'Departure',
    accessorFn: (row) => row.departureAt,
    cell: ({ getValue }) => formatDateTime(getValue()),
  },
  {
    id: 'estimatedArrivalAt',
    header: 'ETA',
    accessorFn: (row) => row.estimatedArrivalAt,
    cell: ({ getValue }) => formatDateTime(getValue()),
  },
  {
    id: 'freeCbm',
    header: 'Free CBM',
    accessorFn: (row) => row.availableCbm,
  },
  {
    id: 'totalCbm',
    header: 'Total CBM',
    accessorFn: (row) => row.totalCbm,
  },
  {
    id: 'bookings',
    header: 'Bookings',
    accessorFn: (row) => row.bookingsCount,
  },
  {
    id: 'status',
    header: 'Status',
    accessorFn: (row) => row.displayStatus,
    cell: ({ getValue }) => <StatusPill status={getValue().toUpperCase()} />,
  },
];
