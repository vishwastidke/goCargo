const SIZES = {
  sm: 'h-6 w-6 text-caption',
  md: 'h-8 w-8 text-small',
};

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export default function Avatar({ name, size = 'md', className = '' }) {
  return (
    <span
      aria-label={name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-medium text-accent-ink ${SIZES[size]} ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
