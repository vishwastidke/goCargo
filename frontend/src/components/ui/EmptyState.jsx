export default function EmptyState({
  icon: Icon, 
  title,
  message,
  action, 
  className = '',
}) {
  return (
    <div className={`flex flex-col items-center px-4 py-8 text-center ${className}`}>
      {Icon && (
        <span
          aria-hidden="true"
          className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-neutral-soft text-neutral-ink"
        >
          <Icon size={20} />
        </span>
      )}

      <h3 className="text-title text-ink">{title}</h3>

      {message && (
        <p className="mt-1 max-w-xs text-small text-ink-muted">{message}</p>
      )}

      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}