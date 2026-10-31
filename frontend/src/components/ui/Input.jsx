import { forwardRef } from 'react';

const Input = forwardRef(function Input(
  { type = 'text', invalid = false, className = '', ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      type={type}
      aria-invalid={invalid ? 'true' : undefined}
      className={`
        w-full px-3 py-2 rounded-control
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

export default Input;
