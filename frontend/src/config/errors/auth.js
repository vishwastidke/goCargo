export const AUTH_ERRORS = {
  INVALID_CREDENTIALS: {
    tone: 'danger',
    message: 'Email or password is incorrect.',
  },
  EMAIL_NOT_VERIFIED: {
    tone: 'warning',
    message: 'Please verify your email before logging in.',
  },
  TOO_MANY_ATTEMPTS: {
    tone: 'warning',
    message: 'Too many attempts. Please wait a few minutes and try again.',
  },
  EMAIL_ALREADY_EXISTS: {
    tone: 'danger',
    message: 'An account with this email already exists. Try logging in.',
  },
};
