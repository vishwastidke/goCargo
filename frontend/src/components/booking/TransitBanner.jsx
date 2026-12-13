import {
  IconCircleCheck,
  IconKey,
  IconTruck,
  IconCheckbox,
  IconTrain,
  IconMapPinCheck,
} from '@tabler/icons-react';
import { getTransitBannerContent, getLatestStep } from '../../config/bookingUiStatus.js';

const ICONS = {
  'circle-check': IconCircleCheck,
  key: IconKey,
  train: IconTrain,
  checkbox: IconCheckbox,
  map: IconMapPinCheck,
};

const TONE = {
  success: {
    box: 'bg-success-soft border-success-line text-success-ink',
    dot: 'bg-success',
  },
  accent: {
    box: 'bg-accent-soft border-accent-line text-accent-ink',
    dot: 'bg-accent',
  },
};

export default function TransitBanner({ uiState, booking, container, steps }) {
  const latestStep = getLatestStep(steps);
  const content = getTransitBannerContent(uiState, { booking, container, latestStep });
  if (!content) return null;

  const tone = TONE[content.tone] ?? TONE.accent;
  const Icon = ICONS[content.icon] ?? IconTruck;

  // The server only sends the code to the owning shipper. Admin gets null.
  const code = content.showCode ? booking.deliveryCode : null;
  return (
    <div className={`rounded-banner border p-4 ${tone.box}`}>
      <div className="flex items-center gap-3">
        <Icon size={20} stroke={1.75} className="mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-title">{content.title}</p>
          {content.message && <p className="mt-0.5 text-body">{content.message}</p>}

          {content.showCode && (
            <div className="mt-3">
              {code ? (
                <p
                  className="inline-block rounded-banner border border-accent-line bg-surface px-4 py-2 text-display tracking-widest text-ink"
                  aria-label={`Delivery code ${code.split('').join(' ')}`}
                >
                  {code}
                </p>
              ) : (
                <p className="text-small">The delivery code is only visible to the shipper.</p>
              )}
              <p className="mt-2 text-caption">The code was also emailed to the consignee.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
