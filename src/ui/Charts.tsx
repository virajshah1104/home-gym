/**
 * Small charts without a library. Bars are plain boxes and the line is a stretched
 * SVG, so both fit any width and stay crisp.
 */
export interface ChartPoint {
  label: string
  value: number
}

const compact = (value: number) =>
  value >= 10_000
    ? `${Math.round(value / 1000)}k`
    : value >= 1000
      ? `${(value / 1000).toFixed(1)}k`
      : String(Math.round(value * 10) / 10)

export function BarChart({ points, label }: { points: ChartPoint[]; label: string }) {
  const max = Math.max(1, ...points.map((p) => p.value))
  return (
    <figure aria-label={label}>
      <ul className="flex h-36 items-stretch gap-1.5">
        {points.map((point) => (
          <li
            key={point.label}
            className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1"
            aria-label={`${point.label}: ${point.value.toLocaleString()}`}
          >
            <span className="text-fg text-[10px] tabular-nums" aria-hidden="true">
              {point.value > 0 ? compact(point.value) : ''}
            </span>
            <span
              className="bg-accent w-full rounded-t-md"
              style={{
                height: `${(point.value / max) * 100}px`,
                minHeight: point.value > 0 ? 4 : 0,
              }}
              aria-hidden="true"
            />
            <span
              className="text-muted border-line w-full border-t pt-1 text-center text-[10px] whitespace-nowrap"
              aria-hidden="true"
            >
              {point.label}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  )
}

export function LineChart({
  points,
  label,
  unit = '',
}: {
  points: ChartPoint[]
  label: string
  unit?: string
}) {
  if (!points.length) return null
  const values = points.map((p) => p.value)
  const low = Math.min(...values)
  const high = Math.max(...values)
  // Keeps a flat line in the middle rather than on an edge
  const pad = (high - low) * 0.1 || 1
  const y = (value: number) => 100 - ((value - low + pad) / (high - low + 2 * pad)) * 100
  const x = (i: number) => (points.length === 1 ? 50 : 2 + (i / (points.length - 1)) * 96)
  const first = points[0]
  const last = points[points.length - 1]
  const format = (value: number) => `${Math.round(value * 10) / 10}${unit && ` ${unit}`}`

  return (
    <figure
      aria-label={`${label}: from ${format(first.value)} on ${first.label} to ${format(last.value)} on ${last.label}`}
    >
      <div className="flex gap-2" aria-hidden="true">
        <div className="text-muted flex h-36 flex-col justify-between text-right text-[10px] tabular-nums">
          <span>{format(high)}</span>
          <span>{format(low)}</span>
        </div>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="border-line text-accent h-36 min-w-0 flex-1 overflow-visible border-b"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline
            points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')}
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
          {points.map((p, i) => (
            // A zero-length line with round caps draws a dot that doesn't stretch
            <path
              key={i}
              d={`M${x(i)} ${y(p.value)}h0`}
              strokeWidth={points.length > 30 ? 4 : 8}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      </div>
      <div
        className="text-muted flex justify-between pt-1 text-[10px]"
        aria-hidden="true"
      >
        <span>{first.label}</span>
        {points.length > 1 && <span>{last.label}</span>}
      </div>
    </figure>
  )
}
