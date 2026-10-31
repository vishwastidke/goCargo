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

const ICONS = {
  mail: IconMail,
  'circle-check': IconCircleCheck,
  'circle-x': IconCircleX,
  'alert-circle': IconAlertCircle,
  clock: IconClock,
  ban: IconBan,
};

export default function AuthStatusScreen({ status, summary, onResend, children }) {
  // console.log("authstsc-tone:", status.tone)
  // console.log("authstsc-icon:", status.icon)
  // console.log("authstsc-title:", status.title)
  // console.log("authstsc-message:", status.message)
  const navigate = useNavigate();
  const SelectedIcon = ICONS[status?.icon] ?? IconAlertCircle;
  return (
    <AuthLayout>
      {status && (
        <StateCard
          tone={status.tone}
          icon={SelectedIcon}
          title={status.title}
          message={status.message}
          summary={summary}
          action={
            status.action
              ? {
                  label: status.action.label,
                  onClick:
                    status.action.type === 'resend' ? onResend : () => navigate(status.action.to),
                }
              : undefined
          }
        />
      )}
      {children}
    </AuthLayout>
  );
}
