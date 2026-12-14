import api from '../../../api/api.js';

export const registerFullAccount = async (formData) => {
  const response = await api.post('/auth/register', formData);
  return response.data;
};

// export const loginUser = async ({ email, password }) => {
//   const res = await api.post('/auth/login', { email, password });
//   console.log("debugloginerror", res)
//   return res.data;
// };

export const loginUser = async ({ email, password }) => {
  console.log('1. loginUser called');
  try {
    const res = await api.post('/auth/login', { email, password });
    console.log('2. login success', res.status, res.data);
    return res.data;
  } catch (err) {
    console.log('3. login failed', err.response?.status, err.response?.data, err.message);
    throw err; // so your form can still show the error
  }
};

let inflight = null;

export function fetchCurrentUser() {
  if (!inflight) {
    inflight = api
      .get('/auth/current-user')
      .then((res) => res.data?.data)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export const logoutUser = async () => {
  const res = await api.post('/auth/logout');
  return res.data;
};

export const verifyEmail = async (verificationToken) => {
  const res = await api.get(`/auth/verify-email/${verificationToken}`);
  return res.data;
};

export const resendVerifyEmail = async (email) => {
  const res = await api.post('/auth/resend-email-verification', { email: email });
  return res.data;
};

export const resendVerifyEmailByToken = (verificationToken) =>
  api.post('/auth/resend-verification-by-token', { verificationToken });
