import type { ReactNode } from 'react'

const clamp = (value: number) => Math.min(1, Math.max(0, value))

/** A progress ring. `ghost` draws a fainter arc behind, such as what is planned. */
export function Ring({
  fraction,
  ghost = 0,
  width = 3,
  className,
  children,
}: {
  fraction: number
  ghost?: number
  width?: number
  className: string
  children?: ReactNode
}) {
  const radius = 18 - width / 2
  const length = 2 * Math.PI * radius
  const arc = (value: number, style: string) => (
    <circle
      cx="18"
      cy="18"
      r={radius}
      fill="none"
      strokeWidth={width}
      strokeLinecap="round"
      className={style}
      strokeDasharray={length}
      strokeDashoffset={length * (1 - clamp(value))}
      // A round cap would still show a dot at zero
      opacity={value > 0 ? 1 : 0}
    />
  )

  return (
    <div className={`relative shrink-0 ${className}`}>
      <svg viewBox="0 0 36 36" className="size-full -rotate-90" aria-hidden="true">
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          strokeWidth={width}
          className="stroke-line"
        />
        {arc(ghost, 'stroke-accent/20')}
        {arc(fraction, 'stroke-accent transition-[stroke-dashoffset] duration-500')}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {children}
      </div>
    </div>
  )
}
