import { IconCheck } from '@tabler/icons-react';
import { TRANSIT_ORDER, formatDateTime } from '../../config/bookingUiStatus.js';

const STEP_LABEL = {
  GATE_IN: 'Gate-in done',
  DISPATCHED: 'Dispatched',
  IN_TRANSIT: 'In transit',
  ARRIVED: 'Arrived',
  DESTUFFED: 'Destuffed',
  DELIVERED: 'Delivered',
};

export default function TransitTimeline({ steps = [], bookingStatus }) {
  // Nothing moves until the booking is paid
  if (bookingStatus === 'HELD' || bookingStatus === 'EXPIRED') {
    return (
      <p className="text-small text-ink-muted">
        Transit updates start once the booking is confirmed.
      </p>
    );
  }

  const byStatus = new Map(steps.map((s) => [s.status, s]));

  // The first step without a record is the "next" one
  const nextStatus = TRANSIT_ORDER.find((s) => !byStatus.has(s));

  const hasAutoUpdate = TRANSIT_ORDER.some((status) => byStatus.get(status)?.source === 'SYSTEM');

  return (
    <div>
      <ol className="flex w-full">
        {TRANSIT_ORDER.map((status, index) => {
          const step = byStatus.get(status);
          const done = Boolean(step);
          const isNext = status === nextStatus;
          const isLast = index === TRANSIT_ORDER.length - 1;

          // The line to the next step is green only once that next step is done
          const nextDone = Boolean(byStatus.get(TRANSIT_ORDER[index + 1]));

          return (
            <li key={status} className="relative flex-1 px-1 text-center">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 top-[9px] h-px w-full ${
                    nextDone ? 'bg-success' : 'bg-line'
                  }`}
                />
              )}

              <span
                className={`relative z-10 mx-auto flex h-5 w-5 items-center justify-center rounded-full border ${
                  done
                    ? 'border-success bg-success text-white'
                    : isNext
                      ? 'border-accent-line bg-accent-soft'
                      : 'border-line-strong bg-surface'
                }`}
              >
                {done && <IconCheck size={12} stroke={3} />}
              </span>

              <div className="mt-2">
                <p className={`text-small ${done ? 'text-ink' : 'text-ink-muted'}`}>
                  {STEP_LABEL[status]}
                </p>
                {done ? (
                  <p className="text-caption text-ink-muted">{formatDateTime(step.occurredAt)}</p>
                ) : isNext ? (
                  <p className="text-caption text-ink-muted">Up next</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      {hasAutoUpdate && (
        <p className="mt-3 text-caption text-ink-muted">Steps are updated automatically.</p>
      )}
    </div>
  );
}
