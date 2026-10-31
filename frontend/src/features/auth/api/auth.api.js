import api from '../../../api/api.js';

export const registerFullAccount = async (formData) => {
  console.log('Register payload to backend:', formData);
  const response = await api.post('/auth/register', formData);
  return response.data;
};

export const loginUser = async ({ email, password }) => {
  const res = await api.post('/auth/login', { email, password });
  return res.data;
};
// export const getCurrentUser = async()=>{
//   const res = await api.get("/auth/current-user");
//   console.log("currentuser:",res);
//   return res.data;
// }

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

export const verifyEmail = async (token) => {
  const res = await api.get('/auth/verify-email', { params: { token } });
  return res.data;
};

export const resendVerifyEmail = async (email) => {
  const res = await api.post('/auth/resend-email-verification', { email: email });
  return res.data;
};
