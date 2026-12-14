import { useNavigate } from 'react-router-dom';
import {
  IconMail,
  IconCircleCheck,
  IconCircleX,
  IconAlertCircle,
  IconClock,
  IconBan,
} from '@tabler/icons-react';
import AuthLayout from '../../components/layout/AuthLayout';
import StateCard from '../../components/data/StateCard';
import Button from '../../components/ui/Button';
const ICONS = {
  mail: IconMail,
  'circle-check': IconCircleCheck,
  'circle-x': IconCircleX,
  'alert-circle': IconAlertCircle,
  clock: IconClock,
  ban: IconBan,
};

export default function AuthStatusScreen({ status, summary, onResend, children }) {
  const navigate = useNavigate();
  const SelectedIcon = ICONS[status?.icon] ?? IconAlertCircle;

  const action = status?.action ? (
    <Button onClick={status.action.type === 'resend' ? onResend : () => navigate(status.action.to)}>
      {status.action.label}
    </Button>
  ) : undefined;

  return (
    <AuthLayout>
      {status && (
        <StateCard
          tone={status.tone}
          icon={SelectedIcon}
          title={status.title}
          message={status.message}
          summary={summary}
          action={action}
        />
      )}
      {children}
    </AuthLayout>
  );
}
