const ChipGroup = function ChipGroup({
  options, 
  value, 
  onChange,
  multiple = false,
  invalid = false,
  id,
  className = '',
  'aria-describedby': describedBy,
}) {
  const isSelected = (v) => (multiple ? value?.includes(v) : value === v);

  const toggle = (v) => {
    if (!multiple) {
      onChange(v);
      return;
    }
    const current = value || [];
    onChange(current.includes(v) ? current.filter((x) => x !== v) : [...current, v]);
  };

  return (
    <div
      id={id}
      role="group"
      aria-invalid={invalid ? 'true' : undefined}
      aria-describedby={describedBy}
      className={`flex flex-wrap gap-2 ${className}`}
    >
      {options.map((opt) => {
        const selected = isSelected(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(opt.value)}
            className={`
              rounded-full border px-3 py-1 text-small
              transition-colors duration-200
              focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-line
              ${
                selected
                  ? 'bg-accent-soft text-accent-ink border-accent-line'
                  : `bg-surface text-ink-soft hover:bg-page ${
                      invalid ? 'border-danger' : 'border-line-strong'
                    }`
              }
            `}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};

export default ChipGroup;