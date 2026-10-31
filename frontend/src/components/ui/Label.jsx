export default function Label({ htmlFor, required = false, children, className = '' }) {
  return (
    <label
      htmlFor={htmlFor}
      className={`relative inline-block mb-1 pr-2 text-small font-medium text-ink-soft ${className}`}
    >
      {children}
      {required && (
        <span
          aria-hidden="true"
          className="absolute top-0 right-0 text-caption text-danger leading-none"
        >
          *
        </span>
      )}
    </label>
  );
}
