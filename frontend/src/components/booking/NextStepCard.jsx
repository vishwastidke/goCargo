import {
  IconClock,
  IconKey,
  IconCircleCheck,
  IconCheckbox,
  IconTrain,
  IconMapPinCheck,
} from '@tabler/icons-react';
import { UI_STATE, formatDateTime } from '../../config/bookingUiStatus.js';
import DeliveryCodeBox from './DeliveryCodeBox';
import Card from '../ui/Card.jsx';
import { DemoCodeHint } from '../../features/demo/DemoCodeHint.jsx';
const STEP_ACTION = {
  GATE_IN: 'gate-in',
  DISPATCHED: 'dispatch',
  IN_TRANSIT: 'in-transit update',
  ARRIVED: 'arrival',
  DESTUFFED: 'destuffing',
};

function Info({ icon: Icon, title, message, tone }) {
  return (
    <div className={`flex items-center gap-3 `}>
      <Icon size={20} stroke={1.75} className="mt-0.5 shrink-0 text-ink-soft" />
      <div>
        <p className="text-title text-ink">{title}</p>
        {message && <p className="mt-0.5 text-body text-ink-soft">{message}</p>}
      </div>
    </div>
  );
}

export default function NextStepCard({ booking, uiState, nextStep }) {
  let content;

  switch (uiState) {
    case UI_STATE.HELD:
      content = <Info icon={IconClock} title="Waiting for payment" />;
      break;

    case UI_STATE.EXPIRED:
      content = (
        <Info icon={IconClock} title="Expired" message="The shipper did not pay in time." />
      );
      break;

    case UI_STATE.GATE_IN:
      content = (
        <Info
          icon={IconCheckbox}
          title="Gate-in done"

          message={
            nextStep
              ? `Next automatic update: ${STEP_ACTION[nextStep.status]} at ${formatDateTime(nextStep.dueAt)}.`
              : 'Updates happen automatically. Nothing to do right now.'
          }
        />
      );
      break;

    case UI_STATE.IN_TRANSIT:
      content = (
        <Info
          icon={IconTrain}
          title="In transit"
          message={
            nextStep
              ? `Next automatic update: ${STEP_ACTION[nextStep.status]} at ${formatDateTime(nextStep.dueAt)}.`
              : 'Updates happen automatically. Nothing to do right now.'
          }
        />
      );
      break;

    case UI_STATE.CONFIRMED:
      content = (
        <Info
          icon={IconClock}
          title="Booking confirmed"
          message={
            nextStep
              ? `Next automatic update: ${STEP_ACTION[nextStep.status]} at ${formatDateTime(nextStep.dueAt)}.`
              : 'Updates happen automatically. Nothing to do right now.'
          }
        />
      );
      break;
    case UI_STATE.ARRIVED:
      content = (
        <div className="flex flex-col gap-3">
          <Info
            icon={IconMapPinCheck}
            title="Reached to destination"
            message={
              nextStep
                ? `Next automatic update: ${STEP_ACTION[nextStep.status]} at ${formatDateTime(nextStep.dueAt)}.`
                : 'Updates happen automatically. Nothing to do right now.'
            }
          />
        </div>
      );
      break;

    case UI_STATE.DESTUFFED:
      content = (
        <div className="flex flex-col gap-3">
          <Info
            icon={IconKey}
            title="Awaiting delivery code"
            message="Cargo is destuffed. Enter the code from the receiver to complete the handover."
          />
          <DeliveryCodeBox booking={booking} />
          <DemoCodeHint bookingId={booking.id} />
        </div>
      );
      break;

    case UI_STATE.DELIVERED:
      content = (
        <Info
          icon={IconCircleCheck}
          title="Delivered"
          message={
            booking.deliveredAt ? `Handed over on ${formatDateTime(booking.deliveredAt)}.` : ''
          }
        />
      );
      break;

    default:
      return null;
  }

  return <Card className="bg-accent-soft">{content}</Card>;
}
