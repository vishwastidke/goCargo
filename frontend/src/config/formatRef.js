const PREFIX = {
  container: 'CN',
  booking: 'BK',
};

// The uuid stays the real id for URLs and API calls. This is display only.
export function formatRef(type, uuid) {
  if (!uuid) return '';
  const short = uuid.replace(/-/g, '').slice(0, 8).toUpperCase();
  return `${PREFIX[type]}-${short}`;
}

export const formatCbm = (n) => Number(n).toFixed(2);
