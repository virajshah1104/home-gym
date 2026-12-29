import { solveFigure, type Demo, type Point, type Side } from '../domain/pose.ts'

const FLOOR = 170

const points = (...list: Point[]) => list.map((p) => p.join(',')).join(' ')

/** An arm or leg, with a dark edge so it stands out where it crosses the body. */
function Limb({ joints, far }: { joints: Point[]; far: boolean }) {
  const line = {
    points: points(...joints),
    fill: 'none',
    strokeLinecap: 'round' as const,
  }
  return (
    <g strokeLinejoin="round">
      {!far && <polyline {...line} stroke="var(--color-surface)" strokeWidth="13" />}
      <polyline
        {...line}
        stroke={far ? 'var(--color-figure-far)' : 'var(--color-figure)'}
        strokeWidth="9"
      />
    </g>
  )
}

/** A hex dumbbell in your weight colour, centred on the hand. */
function Dumbbell({
  at: [x, y],
  view,
  far,
}: {
  at: Point
  view: Demo['dumbbells'][number]['view']
  far: boolean
}) {
  const colour = far ? 'var(--color-weight-far)' : 'var(--color-weight)'
  if (view === 'end') {
    const hexagon = Array.from({ length: 6 }, (_, i): Point => {
      const angle = (i * Math.PI) / 3
      return [x + 10 * Math.cos(angle), y + 10 * Math.sin(angle)]
    })
    return (
      <g>
        <polygon points={points(...hexagon)} fill={colour} />
        <circle cx={x} cy={y} r="2.5" fill="var(--color-surface)" />
      </g>
    )
  }
  // A hex head seen from the side is a block with its corners cut
  const head = (offset: number) => (
    <polygon
      points={points(
        [offset - 2, -9],
        [offset + 2, -9],
        [offset + 5, -5],
        [offset + 5, 5],
        [offset + 2, 9],
        [offset - 2, 9],
        [offset - 5, 5],
        [offset - 5, -5],
      )}
      fill={colour}
    />
  )
  return (
    <g transform={`translate(${x} ${y}) rotate(${view === 'upright' ? 90 : 0})`}>
      <line x1="-9" x2="9" stroke={colour} strokeWidth="5" />
      {head(-11)}
      {head(11)}
    </g>
  )
}

/** One still frame of a demo: 0 is the lowered position, 1 the lifted one. */
export function ExerciseFigure({
  demo,
  lift,
  className,
}: {
  demo: Demo
  lift: number
  className?: string
}) {
  const figure = solveFigure(demo, lift)
  const toes = demo.toes ?? [[14, 2]]

  const limbs = (side: Side, index: 0 | 1) => {
    const toe = toes[index] ?? toes[0]
    const far = index === 1
    // Toes pointing down stop at the floor
    const toeEnd: Point = [
      side.foot[0] + toe[0],
      Math.min(side.foot[1] + toe[1], FLOOR - 4),
    ]
    return (
      <>
        <Limb far={far} joints={[side.hip, side.knee, side.foot, toeEnd]} />
        <Limb far={far} joints={[side.shoulder, side.elbow, side.hand]} />
      </>
    )
  }

  const dumbbells = (hand: 'near' | 'far') =>
    demo.dumbbells
      .filter((d) => d.hand === hand)
      .map((d) => (
        <Dumbbell key={hand} at={figure[hand].hand} view={d.view} far={hand === 'far'} />
      ))

  return (
    <svg viewBox="0 0 240 180" className={className} aria-hidden="true">
      <line
        x1="10"
        x2="230"
        y1={FLOOR}
        y2={FLOOR}
        stroke="var(--color-floor)"
        strokeWidth="2"
      />
      {demo.mat && (
        <rect
          x={demo.mat[0]}
          y={FLOOR - 5}
          width={demo.mat[1] - demo.mat[0]}
          height="5"
          rx="2.5"
          fill="var(--color-mat)"
        />
      )}
      {demo.bench && (
        <g stroke="var(--color-equipment)" strokeLinecap="round">
          {demo.bench.legs.map(([x, y]) => (
            <line key={x} x1={x} x2={x} y1={y} y2={FLOOR - 3} strokeWidth="5" />
          ))}
          {demo.bench.pads.map(([[x1, y1], [x2, y2]]) => (
            <line key={x1} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="10" />
          ))}
        </g>
      )}
      {limbs(figure.far, 1)}
      {dumbbells('far')}
      <polyline
        points={points(figure.near.hip, figure.near.shoulder)}
        stroke="var(--color-figure-torso)"
        strokeWidth="18"
        strokeLinecap="round"
      />
      <circle cx={figure.head[0]} cy={figure.head[1]} r="10" fill="var(--color-figure)" />
      {limbs(figure.near, 0)}
      {dumbbells('near')}
    </svg>
  )
}
