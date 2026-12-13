export const formatClock = (iso) =>
  new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export const formatListTime = (iso) => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? formatClock(iso)
    : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
};
