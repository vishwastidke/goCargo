export default function StatTile({ label, value, hint }) {
  return (
    <div className="rounded-banner bg-accent-soft p-4">
      <p className="text-small text-ink-soft">{label}</p>
      <p className="mt-1 text-display text-ink">{value}</p>
      {hint && <p className="mt-1 text-caption text-ink-muted">{hint}</p>}
    </div>
  );
}
