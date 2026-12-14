import Card from './Card';
import DetailsList from '../data/DetailsList';
import { formatRef } from '../../config/formatRef';

const fmtDateTime = (d) =>
  new Date(d).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

export default function ContainerSummary({
  container: c,
  bookingClosesAt,
  variant = 'card', // 'card' | 'strip'
}) {
  const containerId = formatRef('container', c.id);
  const route = `${c.originTerminal} → ${c.destinationTerminal}`;

  // Compact version, pinned at the top of the chat
  if (variant === 'strip') {
    return (
      <div className="min-w-0 ">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-small font-medium text-ink">{route}</p>
          <span className="shrink-0 text-caption text-ink-muted">{containerId}</span>
        </div>
        <p className="mt-0.5 truncate text-caption text-ink-muted">
          {[
            c.lspCompanyName,
            c.containerType,
            `Departs ${fmtDateTime(c.departureAt)}`,
            `Arrives ${fmtDateTime(c.estimatedArrivalAt)}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
    );
  }

  // Full version
  const rows = [
    { label: 'Operator', value: c.lspCompanyName },
    { label: 'Container type', value: c.containerType },
    { label: 'Departs', value: fmtDateTime(c.departureAt) },
    { label: 'Cut-off', value: fmtDateTime(c.cutoffAt) },
    bookingClosesAt && { label: 'Booking closes', value: fmtDateTime(bookingClosesAt) },
    { label: 'Arrives', value: fmtDateTime(c.estimatedArrivalAt) },
    c.minCbmRequired && { label: 'Minimum booking', value: `${c.minCbmRequired} CBM` },
    { label: 'Rate', value: `₹${c.pricePerCbm} per CBM` },
  ].filter(Boolean);

  return (
    <Card title={containerId} subtitle={route}>
      <DetailsList rows={rows} />
    </Card>
  );
}
