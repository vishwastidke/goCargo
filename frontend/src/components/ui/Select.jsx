import { forwardRef } from 'react';

const Select = forwardRef(function Select(
  { invalid = false, placeholder, className = '', children, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      aria-invalid={invalid ? 'true' : undefined}
      className={`
        w-full px-3 py-2 rounded-control
        bg-surface text-small text-ink
        border ${invalid ? 'border-danger' : 'border-line-strong'}
        outline-none transition-colors duration-200
        focus:ring-2 focus:ring-accent-line
        disabled:bg-page disabled:text-ink-muted disabled:cursor-not-allowed
        ${className}
      `}
      {...props}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {children}
    </select>
  );
});

export default Select;
