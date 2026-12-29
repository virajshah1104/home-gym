const stepButton =
  'bg-surface border-line size-14 shrink-0 rounded-2xl border text-3xl leading-none font-semibold select-none transition-[scale] duration-100 active:bg-line active:scale-95 disabled:opacity-30 disabled:active:scale-100 motion-reduce:transition-none short:size-12'

/** Large − and + buttons around a value, for one-handed use. */
export function Stepper({
  label,
  value,
  onStep,
  canDecrease = true,
  canIncrease = true,
}: {
  label: string
  value: string
  onStep: (direction: 1 | -1) => void
  canDecrease?: boolean
  canIncrease?: boolean
}) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-3">
      <button
        type="button"
        aria-label={`Decrease ${label.toLowerCase()}`}
        className={stepButton}
        disabled={!canDecrease}
        onClick={() => onStep(-1)}
      >
        −
      </button>
      <p className="min-w-0 flex-1 text-center">
        <output className="short:text-2xl block text-3xl font-bold tabular-nums">
          {value}
        </output>
        <span className="text-muted text-xs font-semibold tracking-wide uppercase">
          {label}
        </span>
      </p>
      <button
        type="button"
        aria-label={`Increase ${label.toLowerCase()}`}
        className={stepButton}
        disabled={!canIncrease}
        onClick={() => onStep(1)}
      >
        +
      </button>
    </div>
  )
}
