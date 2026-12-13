import api from '../../../api/api.js';

export const chatKeys = {
  messages: (bookingId) => ['chat', 'messages', bookingId],
  threads: ['chat', 'threads'],
  unread: ['chat', 'unread'],
};

export const fetchMessages = async (bookingId, before) => {
  const res = await api.get(`/chat/${bookingId}/messages`, { params: before ? { before } : {} });
  return res.data?.data;
};

export const postMessage = async (bookingId, body) => {
  const res = await api.post(`/chat/${bookingId}/messages`, body);
  return res.data?.data;
};

export const postRead = async (bookingId) => {
  const res = await api.post(`/chat/${bookingId}/messages/read`);
  return res.data?.data;
};

export const fetchThreads = async () => {
  const res = await api.get('/chat/threads');
  return res.data?.data;
};

export const fetchUnread = async () => {
  const res = await api.get('/chat/unread');
  return res.data?.data;
};
