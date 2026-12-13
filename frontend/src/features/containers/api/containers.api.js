import api from '../../../api/api.js';

export const addContainer = async (data) => {
  const res = await api.post('/container/create-container', data);
  return res.data;
};

export const updateContainer = async (containerId, formData) => {
  const res = await api.patch(`/container/update-container/${containerId}`, formData);
  return res.data;
};

export const getContainerById = async (containerId) => {
  const res = await api.get(`/container/get-container/${containerId}`);
  return res.data;
};

export const getMyContainers = async ({ tab, page, limit }) => {
  const res = await api.get('/container/my-containers', { params: { tab, page, limit } });
  return res.data?.data?.containers;
};

export const getTerminals = async () => {
  const res = await api.get('/terminal/get-terminals');
  return res.data?.data?.terminals;
};
