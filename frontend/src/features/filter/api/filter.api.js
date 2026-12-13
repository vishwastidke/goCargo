import api from '../../../api/api.js';

export const searchContainers = async (params) => {
  const res = await api.get('/container/find-containers', { params });
  return res.data?.data?.result;
};
