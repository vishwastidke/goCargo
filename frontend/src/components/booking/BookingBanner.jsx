import { useMemo, useState } from 'react';
import { IconClock, IconCircleX, IconCircleCheck } from '@tabler/icons-react';
import Button from '../ui/Button';
import Countdown from '../ui/CountDown';
import ConfirmDialog from '../ui/ConfirmDialog';
import { getBookingUiState, UI_STATE } from '../../config/bookingUiStatus';
import TransitBanner from './TransitBanner';

// The deadline is built from the server's seconds, not the browser clock.
// It only changes when new data arrives, so a refresh never resets the clock.
function useHoldDeadline(secondsRemaining, dataUpdatedAt) {
  return useMemo(
    () => (secondsRemaining == null ? null : new Date(dataUpdatedAt + secondsRemaining * 1000)),
    [secondsRemaining, dataUpdatedAt],
  );
}

export default function BookingBanner({
  booking,
  transit,
  role,
  secondsRemaining,
  dataUpdatedAt,
  onExpire,
  onPayNow,
  onRelease,
  releasing,
  onBookAgain,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const state = getBookingUiState(booking, transit);
  const until = useHoldDeadline(secondsRemaining, dataUpdatedAt);
  const isShipper = role === 'SHIPPER';

  if (state === UI_STATE.HELD) {
    return (
      <div className="flex items-center justify-between gap-4 rounded-banner border border-warning-line bg-warning-soft p-4">
        <div className="flex items-center gap-3">
          <IconClock size={20} className="text-warning-ink" />
          <div>
            <p className="text-small text-warning-ink">
              Space held for you. Pay before time runs out.
            </p>
            {until && (
              <span className="text-display text-warning-ink">
                <Countdown until={until} onExpire={onExpire} />
              </span>
            )}
          </div>
        </div>

        {isShipper && (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="danger"
              onClick={() => setConfirmOpen(true)}
              disabled={releasing}
            >
              Release hold
            </Button>
            <Button size="sm" onClick={onPayNow}>
              Pay now
            </Button>
          </div>
        )}

        <ConfirmDialog
          open={confirmOpen}
          title="Release this hold?"
          message="The space goes back to the container and this booking will end."
          confirmLabel="Release"
          loading={releasing}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={async () => {
            await onRelease();
            setConfirmOpen(false);
          }}
        />
      </div>
    );
  }

  if (state === UI_STATE.EXPIRED) {
    return (
      <div className="flex items-center justify-between gap-4 rounded-banner border border-danger-line bg-danger-soft p-4">
        <div className="flex items-center gap-3">
          <IconCircleX size={20} className="text-danger-ink" />
          <p className="text-small text-danger-ink">
            Hold ended. The space was returned to the container.
          </p>
        </div>
        {isShipper && (
          <Button size="sm" onClick={onBookAgain}>
            Book again
          </Button>
        )}
      </div>
    );
  }

  return <TransitBanner uiState={state} booking={booking} />;
}
