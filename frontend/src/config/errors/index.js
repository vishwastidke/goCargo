import { AUTH_ERRORS } from './auth';

const UNKNOWN_ERROR = {
  tone: 'danger',
  message: 'Something went wrong. Please try again.',
};

export function getApiError(err) {
  console.log('debugerror:', err);
  //if (!err.response) return NETWORK_ERROR
  const code = err?.response?.data?.code || err?.code;
  return AUTH_ERRORS[code] ?? UNKNOWN_ERROR;
}
