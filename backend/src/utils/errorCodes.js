export const ERROR_CODES = {
  INVALID_CREDENTIALS: { status: 401, message: 'Email or password is incorrect.' },
  EMAIL_NOT_VERIFIED: { status: 403, message: 'Email not verified. Please verify your email.' },
  EMAIL_ALREADY_EXISTS: { status: 409, message: 'Email already registered' },
  LINK_EXPIRED: { status: 429, message: 'Please wait a minute before requesting another email' },
  LINK_INVALID: {
    status: 400,
    message: 'This link is invalid or has expired. Please request a new one',
  },
  LSP_PENDING_APPROVAL: { status: 403, message: 'Your account is waiting for admin approval' },
  LSP_REJECTED: { status: 403, message: 'Your application was not approved' },
  ACCOUNT_SUSPENDED: { status: 403, message: 'Your account has been suspended.' },
  TOO_MANY_ATTEMPTS: { status: 429, message: 'Too many attempts. Try again later.' },
  UNAUTHENTICATED: { status: 401, message: 'Please log in.' },
  FORBIDDEN: { status: 403, message: 'You do not have access.' },
  VALIDATION_ERROR: { status: 400, message: 'Invalid input.' },
  INTERNAL_ERROR: { status: 500, message: 'Something went wrong.' },
};
