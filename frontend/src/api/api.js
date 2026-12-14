import axios from 'axios';

// Same origin: the backend serves the frontend
const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
});

const NO_REFRESH_URLS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh-token',
  '/auth/resend-email-verification',
  '/auth/verify-email',
];

const WAKE_STATUSES = [502, 503, 504];
const MAX_WAKE_RETRIES = 4;
const WAKE_DELAY_MS = 3000;

let onAuthFailure = () => {};
export const setOnAuthFailure = (fn) => {
  onAuthFailure = fn;
};

let refreshPromise = null;

// Only one refresh request runs at a time
function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = api
      .post('/auth/refresh-token')
      .catch((err) => {
        const status = err.response?.status;
        if (status === 401 || status === 403) onAuthFailure();
        throw err;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (!original || axios.isCancel(error)) return Promise.reject(error);

    const status = error.response?.status;

    // Server waking up: retry safe (GET) requests only
    const serverWaking = !error.response || WAKE_STATUSES.includes(status);
    const wakeRetries = original.__wakeRetries ?? 0;

    if (serverWaking && original.method === 'get' && wakeRetries < MAX_WAKE_RETRIES) {
      original.__wakeRetries = wakeRetries + 1;
      await new Promise((resolve) => setTimeout(resolve, WAKE_DELAY_MS));
      return api(original);
    }

    // Expired access token: refresh once, then retry
    const isSkipUrl = NO_REFRESH_URLS.some((u) => original.url?.includes(u));
    if (status !== 401 || original._retry || isSkipUrl) {
      return Promise.reject(error);
    }

    original._retry = true;
    await refreshSession();
    return api(original);
  },
);

export default api;

export const getErrorMessage = (error) => {
  if (error?.response?.data) {
    return error.response.data;
  }

  if (error?.request) {
    return 'Cannot reach the server. Please try again.';
  }

  return 'Something went wrong';
};