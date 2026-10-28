// api.js
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1",
  withCredentials: true,
});

// 401 on these means "wrong details" or "no session", not "token expired"
const NO_REFRESH_URLS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh-token",
  "/auth/resend-email-verification",
];

let onAuthFailure = () => {};
export const setOnAuthFailure = (fn) => {
  onAuthFailure = fn;
};

// Many requests failing together share one refresh call
// let refreshPromise = null;

// api.interceptors.response.use(
//   (res) => res,
//   async (error) => {
//     const original = error.config;
//     const status = error.response?.status;
//     const skip = NO_REFRESH_URLS.some((u) => original?.url?.includes(u));

//     if (status !== 401 || !original || original._retry || skip) {
//       return Promise.reject(error);
//     }

//     original._retry = true;

//     try {
//       refreshPromise =
//         refreshPromise ||
//         api.post("/auth/refresh-token").finally(() => {
//           refreshPromise = null;
//         });

//       await refreshPromise;
//       return api(original);
//     } catch (refreshError) {
//       onAuthFailure(); // store.js knows nothing about this, main.jsx wires it
//       return Promise.reject(refreshError);
//     }
//   }
// );
let refreshPromise = null;

// 1. Ensure refresh-token is strictly in NO_REFRESH_URLS to prevent loop


api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    
    // Check if the request is in the skip list
    const isSkipUrl = NO_REFRESH_URLS.some((u) => original?.url?.includes(u));

    // If it's not a 401, or already retried, or is a skipped auth URL:
    if (status !== 401 || !original || original._retry || isSkipUrl) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      // 2. Ensure only ONE refresh request is in flight
      if (!refreshPromise) {
        refreshPromise = api
          .post(
            '/auth/refresh-token',
            {},
            { withCredentials: true } // CRUCIAL if refresh token is in httpOnly cookie
          )
          .then((res) => {
            // If backend returns new access token in JSON body:
            const newAccessToken = res.data?.accessToken || res.data?.data?.accessToken;
            if (newAccessToken) {
              api.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
            }
            return newAccessToken;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const token = await refreshPromise;

      // 3. Update the Authorization header on the retry call
      if (token) {
        original.headers['Authorization'] = `Bearer ${token}`;
      }

      return api(original);
    } catch (refreshError) {
      // 4. Refresh token is dead -> purge state and redirect
      onAuthFailure();
      return Promise.reject(refreshError);
    }
  }
);
export default api;

export const getErrorMessage = (error) =>
  error?.response?.data ||
  (error?.request
    ? "Cannot reach the server. Please try again."
    : "Something went wrong");