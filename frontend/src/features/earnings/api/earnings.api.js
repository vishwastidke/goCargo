import api from '../../../api/api.js';

export const fetchEarnings = async () => {
  const res = await api.get('/earnings');
  return res.data.data; // { summary, items }
};
