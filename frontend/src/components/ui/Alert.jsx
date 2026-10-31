import { IconAlertCircle, IconCircleCheck, IconCircleX, IconX } from '@tabler/icons-react';

const TONES = {
  info: { box: 'bg-accent-soft border-accent-line text-accent-ink', icon: IconAlertCircle },
  success: { box: 'bg-success-soft border-success-line text-success-ink', icon: IconCircleCheck },
  warning: { box: 'bg-warning-soft border-warning-line text-warning-ink', icon: IconAlertCircle },
  danger: { box: 'bg-danger-soft border-danger-line text-danger-ink', icon: IconCircleX },
};

export default function Alert({ tone = 'info', title, onClose, className = '', children }) {
  const { box, icon: Icon } = TONES[tone];
  const urgent = tone === 'danger' || tone === 'warning';

  return (
    <div
      role={urgent ? 'alert' : 'status'}
      className={`flex items-start gap-2 rounded-banner border px-3 py-2 text-small ${box} ${className}`}
    >
      <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0" />

      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div>{children}</div>}
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="shrink-0 rounded-control focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-line"
        >
          <IconX size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
