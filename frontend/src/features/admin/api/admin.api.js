import api from '../../../api/api.js';

export const getOverview = async () => {
  const res = await api.get('/admin/overview');
  return res.data?.data;
};

export const getLsps = async (status) => {
  const res = await api.get('/admin/lsps', { params: status ? { status } : {} });
  return res.data.data;
};

export const approveLsp = async (id) => {
  const res = await api.patch(`/admin/lsps/${id}/approve`);
  return res.data.data;
};

export const rejectLsp = async (id) => {
  const res = await api.patch(`/admin/lsps/${id}/reject`);
  return res.data.data;
};

export const getShippers = async () => {
  const res = await api.get('/admin/exporters');
  return res.data.data;
};

export const getContainers = async () => {
  const res = await api.get('/admin/containers');
  return res.data.data;
};

export const getBookings = async () => {
  const res = await api.get('/admin/bookings');
  return res.data.data;
};
