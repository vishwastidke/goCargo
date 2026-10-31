import { STATUS, TONE_CLASSES } from '../../config/statusConfig';

export default function StatusPill({ status, className = '' }) {
  const config = STATUS[status] ?? { label: status ?? 'Unknown', tone: 'neutral' };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-small font-medium ${TONE_CLASSES[config.tone]} ${className}`}
    >
      {config.label}
    </span>
  );
}
