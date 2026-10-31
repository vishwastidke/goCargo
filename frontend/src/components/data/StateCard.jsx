import DetailsList from './DetailsList';
import { TONE_CLASSES } from '../../config/statusConfig';

export default function StateCard({
  tone = 'neutral',
  icon: Icon,
  title,
  message,
  summary,
  action,
}) {
  console.log({
    icon: typeof Icon,
    title: typeof title,
    message: typeof message,
    summary: typeof summary,
    summaryVal: summary,
    action: typeof action,
  });
  console.log('statecard-tone:', tone);
  console.log('statecard-icon:', Icon);
  console.log('statecard-title:', title);
  console.log('statecard-message:', message);
  console.log('statecard-summary:', summary);
  console.log(typeof summary);
  return (
    <div className="flex flex-col items-center text-center">
      {Icon && (
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-full ${TONE_CLASSES[tone]}`}
        >
          <Icon size={20} stroke={1.5} aria-hidden="true" />
        </div>
      )}

      <h2 className="mt-3 text-heading text-ink">{title}</h2>

      {message && <p className="mt-1 text-body text-ink-soft">{message}</p>}

      {summary ?? (
        <div className="mt-4 w-full rounded-banner bg-page p-3 text-left">
          {/* <DetailsList rows={summary.rows} total={summary.total} /> */}
        </div>
      )}

      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
