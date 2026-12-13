import StatusPill from '../../components/ui/StatusPill';
import { formatDateTime } from '../../config/formatDate';
import { formatRef } from '../../config/formatRef';
import { getDisplayStatus } from '../../config/bookingUiStatus';

export const shipperBookingColumns = [
  { header: 'Booking', id: 'booking', accessorFn: (r) => formatRef('booking', r.id) },
  {
    header: 'Container',
    id: 'container',
    accessorFn: (r) => formatRef('container', r.container?.id),
  },
  { header: 'Operator', id: 'operator', accessorFn: (r) => r.lspCompanyName },
  {
    header: 'Route',
    id: 'route',
    accessorFn: (r) => `${r.originTerminal} → ${r.destinationTerminal}`,
  },
  {
    header: 'Cut-off',
    id: 'cutoff',
    accessorFn: (r) => r.cutoffAt,
    cell: (c) => formatDateTime(c.getValue()),
  },
  { header: 'CBM', id: 'cbm', accessorFn: (r) => r.bookedCbm },
  { header: 'Amount', id: 'amount', accessorFn: (r) => r.totalAmount },
  {
    header: 'Status',
    id: 'status',
    accessorFn: (r) => getDisplayStatus(r),
    cell: (c) => <StatusPill status={c.getValue()} />,
  },
];

export const lspBookingColumns = [
  { header: 'Booking', id: 'booking', accessorFn: (r) => formatRef('booking', r.id) },
  {
    header: 'Container',
    id: 'container',
    accessorFn: (r) => formatRef('container', r.container?.id),
  },
  { header: 'Shipper', id: 'shipper', accessorFn: (r) => r.shipperCompanyName },
  {
    header: 'Route',
    id: 'route',
    accessorFn: (r) => `${r.originTerminal} → ${r.destinationTerminal}`,
  },
  {
    header: 'Cut-off',
    id: 'cutoff',
    accessorFn: (r) => r.cutoffAt,
    cell: (c) => formatDateTime(c.getValue()),
  },
  { header: 'CBM', id: 'cbm', accessorFn: (r) => r.bookedCbm },
  { header: 'Amount', id: 'amount', accessorFn: (r) => r.totalAmount },
  {
    header: 'Status',
    id: 'status',
    accessorFn: (r) => getDisplayStatus(r),
    cell: (c) => <StatusPill status={c.getValue()} />,
  },
];

// The column that changes depending on who is looking
const operatorColumn = {
  header: 'Operator',
  id: 'operator',
  accessorFn: (r) => r.lspCompanyName,
};

const shipperColumn = {
  header: 'Shipper',
  id: 'shipper',
  accessorFn: (r) => r.shipperCompanyName,
};

// Which role sees which column(s)
const partyColumnsByRole = {
  SHIPPER: [operatorColumn],
  LSP: [shipperColumn],
  ADMIN: [shipperColumn, operatorColumn], // admin sees both sides
};

export const getBookingColumns = (role) => [
  { header: 'Booking', id: 'booking', accessorFn: (r) => formatRef('booking', r.id) },
  {
    header: 'Container',
    id: 'container',
    accessorFn: (r) => formatRef('container', r.container?.id),
  },

  ...(partyColumnsByRole[role] ?? []),

  {
    header: 'Route',
    id: 'route',
    accessorFn: (r) => `${r.originTerminal} → ${r.destinationTerminal}`,
  },
  {
    header: 'Cut-off',
    id: 'cutoff',
    accessorFn: (r) => r.cutoffAt,
    cell: (c) => formatDateTime(c.getValue()),
  },
  { header: 'CBM', id: 'cbm', accessorFn: (r) => r.bookedCbm },
  { header: 'Amount', id: 'amount', accessorFn: (r) => r.totalAmount },
  {
    header: 'Status',
    id: 'status',
    accessorFn: (r) => getDisplayStatus(r),
    cell: (c) => <StatusPill status={c.getValue()} />,
  },
];
