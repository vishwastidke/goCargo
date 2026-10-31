import { AUTH_ERRORS } from './auth';

// const NETWORK_ERROR = {
//   tone: 'danger',
//   message: 'Cannot reach the server. Check your internet and try again.',
// }

const UNKNOWN_ERROR = {
  tone: 'danger',
  message: 'Something went wrong. Please try again.',
};

export function getApiError(err) {
  //if (!err.response) return NETWORK_ERROR

  const code = err?.code;
  //console.log("geterr", code)
  return AUTH_ERRORS[code] ?? UNKNOWN_ERROR;
}
