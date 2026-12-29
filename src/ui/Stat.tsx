/** A headline number with a label under it. */
export function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="bg-surface flex flex-col rounded-2xl p-4">
      <dt className="text-muted text-sm">{label}</dt>
      <dd className="order-first text-3xl font-extrabold tabular-nums">{value}</dd>
    </div>
  )
}
