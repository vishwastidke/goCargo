export const AUTH_STATUS = {
  EMAIL_SENT: {
    tone: 'accent',
    icon: 'mail',
    title: 'Check your email',
    message: 'We sent a verification link to your email.',
  },
  EMAIL_VERIFIED: {
    tone: 'success',
    icon: 'circle-check',
    title: 'Email verified',
    message: 'Your email is verified. You can log in now.',
    action: { label: 'Go to login', to: '/?login=1' },
  },
  LINK_EXPIRED: {
    tone: 'warning',
    icon: 'clock',
    title: 'Link expired',
    message: 'This link is no longer valid. Request a new one.',
    action: { label: 'Resend email', type: 'resend' },
  },
  ALREADY_VERIFIED: {
    tone: 'success',
    icon: 'circle-check',
    title: 'Already verified',
    message: 'Your email was verified earlier. You can log in.',
    action: { label: 'Go to login', to: '/?login=1' },
  },
  LINK_INVALID: {
    tone: 'danger',
    icon: 'circle-x',
    title: 'Invalid link',
    message: 'This link is not valid. Please sign up again.',
    action: { label: 'Back to sign up', to: '/' },
  },
  UNKNOWN_ERROR: {
    tone: 'danger',
    icon: 'alert-circle',
    title: 'Something went wrong',
    message: 'Please try again in a moment.',
  },
};

