const RADIUS = 52
const LENGTH = 2 * Math.PI * RADIUS

/** A countdown ring that empties as `fraction` goes from 1 to 0. */
export function TimerRing({
  fraction,
  label,
  caption,
}: {
  fraction: number
  label: string
  caption: string
}) {
  return (
    <div className="short:size-24 relative size-32 shrink-0">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="10"
          className="stroke-line"
        />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className="stroke-accent"
          strokeDasharray={LENGTH}
          strokeDashoffset={LENGTH * (1 - fraction)}
          // A round cap would still show a dot once empty
          opacity={fraction > 0 ? 1 : 0}
        />
      </svg>
      <div
        role="timer"
        className="absolute inset-0 flex flex-col items-center justify-center"
      >
        <span className="short:text-2xl text-3xl font-bold tabular-nums">{label}</span>
        <span className="text-muted text-xs font-semibold uppercase">{caption}</span>
      </div>
    </div>
  )
}
