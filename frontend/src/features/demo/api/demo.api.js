import api from '../../../api/api.js';

export const demoLogin = async (role) =>
  await api.post('/demo/login', { role }).then((r) => r.data.data);
export const fetchDeliveryHint = async (bookingId) =>
  await api.get(`/demo/delivery-code/${bookingId}`).then((r) => r.data.data);
