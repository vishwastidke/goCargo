import api from '../../../api/api.js';
let inflight = null;

export const getProfile = async () => {
  const res = await api.get('/profile/get-profile');
  console.log(res.data.data.data);
  return res.data.data;
};

export const updateProfile = async ({ companyName, companyAddress, contact }) => {
  const res = await api.patch('/profile/update-profile', { companyName, companyAddress, contact });
  return res.data.data;
};
