export default function DetailsList({ rows = [], total }) {
  return (
    <dl className="text-body">
      {rows.map((row) => (
        <div key={row.label} className="flex items-start justify-between gap-4 py-1">
          <dt className="text-ink-soft">{row.label}</dt>
          <dd className="text-right text-ink">{row.value}</dd>
        </div>
      ))}

      {total && (
        <div className="mt-2 flex items-start justify-between gap-4 border-t border-line-strong pt-2">
          <dt className="font-medium text-ink">{total.label}</dt>
          <dd className="text-right font-medium text-ink">{total.value}</dd>
        </div>
      )}
    </dl>
  );
}
