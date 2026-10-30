export const ACCOUNT_STATUS_CODES = [
  'LSP_PENDING_APPROVAL',
  'LSP_REJECTED',
  'ACCOUNT_SUSPENDED',
]

export const ACCOUNT_STATUS = {
  LSP_PENDING_APPROVAL: {
    tone: 'warning',
    icon: 'IconClock',
    title: 'Approval pending',
    message: 'Your account is waiting for admin approval. You can log in once it is approved.',
  },
  LSP_REJECTED: {
    tone: 'danger',
    icon: 'IconCircleX',
    title: 'Application rejected',
    message: 'Your application was not approved. Please contact support.',
  },
  ACCOUNT_SUSPENDED: {
    tone: 'danger',
    icon: 'IconBan',
    title: 'Account suspended',
    message: 'Your account has been suspended. Please contact support.',
  },
}