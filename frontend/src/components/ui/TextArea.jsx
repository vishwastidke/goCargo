import { forwardRef } from 'react';

const Textarea = forwardRef(function Textarea(
  { invalid = false, rows = 3, className = '', ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid ? 'true' : undefined}
      className={`
        w-full px-3 py-2 rounded-control resize-y
        bg-surface text-small text-ink
        border ${invalid ? 'border-danger' : 'border-line-strong'}
        placeholder:text-ink-muted
        outline-none transition-colors duration-200
        focus:ring-2 focus:ring-accent-line
        disabled:bg-page disabled:text-ink-muted disabled:cursor-not-allowed
        ${className}
      `}
      {...props}
    />
  );
});

export default Textarea;
