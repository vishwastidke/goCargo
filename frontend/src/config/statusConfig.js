export const STATUS = {
  // Booking
  HELD:       { label: 'Held',         tone: 'warning' },
  CONFIRMED:  { label: 'Confirmed',    tone: 'success' },
  EXPIRED:    { label: 'Expired',      tone: 'danger' },

  // Transit steps
  GATE_IN:    { label: 'Gate-in done', tone: 'accent' },
  DISPATCHED: { label: 'Dispatched',   tone: 'accent' },
  IN_TRANSIT: { label: 'In transit',   tone: 'accent' },
  ARRIVED:    { label: 'Arrived',      tone: 'accent' },
  DESTUFFED:  { label: 'Destuffed',    tone: 'accent' },
  DELIVERED:  { label: 'Delivered',    tone: 'success' },

  // Accounts and containers
  PENDING:    { label: 'Pending',      tone: 'warning' },
  FULL:       { label: 'Full',         tone: 'warning' },
  ACTIVE:     { label: 'Active',       tone: 'success' },
  OPEN:       { label: 'Open',         tone: 'success' },
  VERIFIED:   { label: 'Verified',     tone: 'success' },
  SUSPENDED:  { label: 'Suspended',    tone: 'danger' },
  REJECTED:   { label: 'Rejected',     tone: 'neutral' },
  INACTIVE:   { label: 'Inactive',     tone: 'neutral' },
  DRAFT:      { label: 'Draft',        tone: 'neutral' },
};

export const TONE_CLASSES = {
  accent:  'bg-accent-soft text-accent-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger:  'bg-danger-soft text-danger-ink',
  neutral: 'bg-neutral-soft text-neutral-ink',
};