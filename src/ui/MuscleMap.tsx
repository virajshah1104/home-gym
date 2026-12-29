import { muscleLabels, type Muscle } from '../domain/schemas/exercise.ts'

/** Distance from the body's middle, height, radii and tilt. Off-centre ones mirror. */
type Patch = [dx: number, y: number, rx: number, ry: number, tilt?: number]

const sideDelts: Patch = [26, 44, 4, 7]
const forearms: Patch = [35, 93, 4, 14, -14]

const patches: Record<Muscle, { front?: Patch; back?: Patch }> = {
  chest: { front: [10, 50, 9.5, 7.5] },
  front_delts: { front: [21, 43, 5, 7] },
  side_delts: { front: sideDelts, back: sideDelts },
  rear_delts: { back: [21, 44, 5.5, 6] },
  triceps: { back: [29, 64, 4.5, 12, -15] },
  biceps: { front: [29, 64, 4.5, 12, -15] },
  forearms: { front: forearms, back: forearms },
  lats: { back: [11, 69, 6.5, 15, 22] },
  upper_back: { back: [0, 48, 13, 11] },
  lower_back: { back: [0, 87, 8, 9] },
  abs: { front: [0, 77, 7, 18] },
  obliques: { front: [12, 80, 3.5, 13] },
  glutes: { back: [9, 107, 8.5, 10] },
  quads: { front: [11, 131, 7, 20] },
  hamstrings: { back: [11, 136, 6.5, 17] },
  calves: { back: [12, 168, 5, 14] },
}

function Body({ view }: { view: 'front' | 'back' }) {
  return (
    <g stroke="var(--color-silhouette)" strokeLinecap="round" fill="none">
      <circle cx="0" cy="17" r="11" fill="var(--color-silhouette)" stroke="none" />
      <path
        d="M-24 36 H24 L15 92 L19 110 H-19 L-15 92 Z"
        fill="var(--color-silhouette)"
        strokeWidth="6"
      />
      {[-1, 1].map((s) => (
        <g key={s}>
          <polyline points={`${s * 25},42 ${s * 32},76 ${s * 39},110`} strokeWidth="11" />
          <polyline
            points={`${s * 11},108 ${s * 12},150 ${s * 13},192`}
            strokeWidth="15"
          />
        </g>
      ))}
      <text
        y="212"
        textAnchor="middle"
        fontSize="12"
        fill="var(--color-muted)"
        stroke="none"
      >
        {view === 'front' ? 'Front' : 'Back'}
      </text>
    </g>
  )
}

/** Front and back of the body with the muscles an exercise works lit up. */
export function MuscleMap({
  primary,
  secondary,
  className,
}: {
  primary: Muscle[]
  secondary: Muscle[]
  className?: string
}) {
  const names = (muscles: Muscle[]) => muscles.map((m) => muscleLabels[m]).join(', ')
  const label = `Works ${names(primary)}${secondary.length ? `; also ${names(secondary)}` : ''}`

  const view = (side: 'front' | 'back', x: number) => (
    <g transform={`translate(${x} 0)`}>
      <Body view={side} />
      {[...secondary, ...primary].map((muscle) => {
        const patch = patches[muscle][side]
        if (!patch) return null
        const [dx, y, rx, ry, tilt = 0] = patch
        return (dx ? [-1, 1] : [1]).map((s) => (
          <ellipse
            key={`${muscle}${s}`}
            cx={dx * s}
            cy={y}
            rx={rx}
            ry={ry}
            transform={`rotate(${tilt * s} ${dx * s} ${y})`}
            fill="var(--color-accent)"
            opacity={primary.includes(muscle) ? 1 : 0.4}
          />
        ))
      })}
    </g>
  )

  return (
    <svg viewBox="0 0 200 216" className={className} role="img" aria-label={label}>
      {view('front', 50)}
      {view('back', 150)}
    </svg>
  )
}
