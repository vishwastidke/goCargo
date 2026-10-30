import { useRef } from 'react';

export default function Tabs({
  tabs, 
  value,
  onChange, 
  label = 'Sections', 
  className = '',
}) {
  const tabRefs = useRef([]);

  const handleKeyDown = (event, index) => {
    const last = tabs.length - 1;
    let next;

    if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;

    event.preventDefault();
    onChange(tabs[next].value);
    tabRefs.current[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={`flex gap-4 overflow-x-auto border-b border-line ${className}`}
    >
      {tabs.map((tab, index) => {
        const selected = tab.value === value;
        return (
          <button
            key={tab.value}
            ref={(el) => (tabRefs.current[index] = el)}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`
              -mb-px flex shrink-0 items-center gap-2
              border-b-2 px-1 py-2 text-small font-medium
              transition-colors duration-200
              focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-line
              ${
                selected
                  ? 'border-accent text-accent-ink'
                  : 'border-transparent text-ink-soft hover:text-ink'
              }
            `}
          >
            {tab.label}
            {tab.count != null && (
              <span
                className={`
                  rounded-full px-2 py-0.5 text-caption
                  ${selected ? 'bg-accent-soft text-accent-ink' : 'bg-neutral-soft text-neutral-ink'}
                `}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}