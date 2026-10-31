import { forwardRef } from 'react';

const VARIANTS = {
  primary: 'bg-accent text-white border border-transparent hover:bg-accent-hover',
  secondary: 'bg-surface text-ink border border-line-strong hover:bg-page',
  danger: 'bg-surface text-danger-ink border border-danger-line hover:bg-danger-soft',
  ghost: 'bg-transparent text-accent-ink border border-transparent hover:bg-accent-soft',
};

const SIZES = {
  md: 'px-3 py-2',
  sm: 'px-2 py-1',
};

const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    icon: Icon, // pass a Tabler component, e.g. icon={IconPlus}
    loading = false,
    disabled = false,
    type = 'button',
    className = '',
    children,
    onExpire,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading ? 'true' : undefined}
      className={`
        inline-flex items-center justify-center gap-2
        rounded-control text-small font-medium
        transition-colors duration-200
        focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-line
        disabled:opacity-50 disabled:cursor-not-allowed
        ${VARIANTS[variant]} ${SIZES[size]} ${className}
      `}
      {...props}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : (
        Icon && <Icon size={16} aria-hidden="true" />
      )}
      {children}
    </button>
  );
});

export default Button;
