import { useQuery } from '@tanstack/react-query';
import PageContainer from '../../../components/layout/PageContainer';
import Card from '../../../components/ui/Card';
import Avatar from '../../../components/ui/Avatar';
import StatusPill from '../../../components/ui/StatusPill';
import Alert from '../../../components/ui/Alert';
import DetailsList from '../../../components/data/DetailsList';
import { getProfile } from '../api/profile.api';
import { selectUser } from '../../../store/AuthSlice';
import { useSelector } from 'react-redux';
const ROLE_LABEL = { SHIPPER: 'Shipper', LSP: 'LSP' };

export default function Profile() {
  const { isLoading, isError } = useQuery({
    queryKey: ['profile'],
    queryFn: getProfile,
  });
  const data = useSelector(selectUser);
  console.log('profile:', data);
  if (isLoading) {
    return (
      <PageContainer size="form">
        <p className="text-body text-ink-muted">Loading profile...</p>
      </PageContainer>
    );
  }

  if (isError || !data) {
    return (
      <PageContainer size="form">
        <Alert tone="danger">Could not load your profile. Please try again.</Alert>
      </PageContainer>
    );
  }

  const {
    name,
    email,
    role,
    companyName,
    companyAddress,
    contact,
    approvalStatus,
    profileComplete,
  } = data?.data;

  const isLsp = role === 'LSP';

  const accountRows = [
    { label: 'Name', value: name },
    { label: 'Email', value: email },
    { label: 'Role', value: ROLE_LABEL[role] ?? role },
  ];

  const companyRows = [
    { label: 'Company name', value: companyName || '-' },
    { label: 'Address', value: companyAddress || '-' },
    { label: 'Contact', value: contact || '-' },
  ];

  return (
    <div className="flex flex-col gap-3">
      {!profileComplete && (
        <Alert tone="warning">Your company details are incomplete. Please contact support.</Alert>
      )}

      <Card>
        <div className="flex items-center gap-3">
          <Avatar name={name} />
          <div className="flex flex-col">
            <span className="text-title text-ink">{name}</span>
            <span className="text-small text-ink-muted">{email}</span>
          </div>
          {isLsp && approvalStatus && (
            <div className="ml-auto">
              <StatusPill status={approvalStatus} />
            </div>
          )}
        </div>
      </Card>

      <Card title="Account">
        <DetailsList rows={accountRows} />
      </Card>

      <Card title="Company details">
        <DetailsList rows={companyRows} />
      </Card>

      <p className="text-caption text-ink-muted " tone="warning">
        To change any of these details, please contact support.
      </p>
    </div>
  );
}
