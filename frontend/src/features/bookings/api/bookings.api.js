import api from '../../../api/api.js';

export const getBookingInfo = async (containerId) => {
  const res = await api.get(`/booking/containers/${containerId}/booking-info`);
  return res.data?.data?.data;
};

export const createHold = async (payload) => {
  const res = await api.post('/booking/hold-space', payload);
  return res.data?.data?.result;
};

export const releaseHold = async (id) => {
  const res = await api.post(`/booking/${id}/release`);
  return res.data?.data;
};

export const getBooking = async (id) => {
  const res = await api.get(`/booking/${id}`);
  return res.data?.data?.result;
};

export const listBookings = async () => {
  const res = await api.get('/booking/list');
  return res.data?.data?.result;
};

export const payBooking = async (id) => {
  const res = await api.post(`/booking/${id}/pay`);
  return res.data?.data;
};

export const confirmDelivery = async (bookingId, code) => {
  const res = await api.post(`/booking/${bookingId}/confirm-delivery`, { code });
  return res.data?.data;
};
