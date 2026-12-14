import { useId } from 'react';

export default function Card({
  title,
  subtitle,
  actions, // optional: buttons or a pill shown on the right of the title
  padded = true, // set false when the card holds a table that should touch the edges
  as: Tag = 'section',
  className = '',
  children,
}) {
  const titleId = useId();

  return (
    <Tag
      aria-labelledby={title ? titleId : undefined}
      className={`rounded-card border border-line bg-surface ${padded ? 'p-4' : ''} ${className}`}
    >
      {(title || actions) && (
        <div
          className={`
            flex items-center justify-between gap-3
            ${padded ? 'mb-3' : 'border-b border-line px-4 py-3'}
          `}
        >
          {(title || subtitle) && (
            <div className="flex flex-col">
              {title && (
                <h2 id={titleId} className="text-title text-ink ">
                  {title}
                </h2>
              )}
              {subtitle && <p className="text-body text-ink">{subtitle}</p>}
            </div>
          )}
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}

      {children}
    </Tag>
  );
}
