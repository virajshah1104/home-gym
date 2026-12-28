/**
 * A side-view figure for exercise demos. A pose only says where the hip, hands and
 * feet are; elbows and knees follow from fixed limb lengths, so limbs never stretch.
 */
export type Point = readonly [x: number, y: number]

export const BODY = {
  torso: 50,
  neck: 15,
  upperArm: 28,
  forearm: 28,
  thigh: 40,
  shin: 40,
}

/** The far side is drawn slightly behind, to give depth. */
export const DEPTH: Point = [7, -3]

export interface Pose {
  hip: Point
  /** Degrees from upright. Positive leans right, the way the figure faces. */
  torso: number
  /** Near side, then far side. Without a far target it copies the near one. */
  hands: [Point, Point?]
  feet: [Point, Point?]
}

export interface Demo {
  /** Where each rep begins. */
  start: 'lifted' | 'lowered'
  lifted: Pose
  lowered: Pose
  /** Roughly which way each joint points when it bends. */
  bend: { knee: Point; elbow: Point; farKnee?: Point; farElbow?: Point }
  /** From the ankle to the toes. */
  toes?: [Point, Point?]
  bench?: { pads: [Point, Point][]; legs: Point[] }
  /** `end` shows the hex face; `upright` and `flat` show the whole dumbbell. */
  dumbbells: { hand: 'near' | 'far'; view: 'end' | 'upright' | 'flat' }[]
}

export interface Side {
  shoulder: Point
  elbow: Point
  hand: Point
  hip: Point
  knee: Point
  foot: Point
}

export interface Figure {
  head: Point
  near: Side
  far: Side
}

const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]]

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

const mix = (a: Point, b: Point, t: number): Point => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
]

/** Finds the middle joint of a two-part limb reaching from `root` towards `target`. */
export function solveLimb(
  root: Point,
  target: Point,
  first: number,
  second: number,
  towards: Point,
): { joint: Point; end: Point } {
  const dx = target[0] - root[0]
  const dy = target[1] - root[1]
  const distance = Math.hypot(dx, dy)
  const reach = Math.min(
    first + second,
    Math.max(Math.abs(first - second) + 0.01, distance),
  )
  const unit: Point = distance ? [dx / distance, dy / distance] : [0, 1]
  const along = (first * first - second * second + reach * reach) / (2 * reach)
  const out = Math.sqrt(Math.max(0, first * first - along * along))
  const side = -unit[1] * towards[0] + unit[0] * towards[1] < 0 ? -1 : 1
  return {
    joint: [
      root[0] + unit[0] * along - unit[1] * out * side,
      root[1] + unit[1] * along + unit[0] * out * side,
    ],
    end: [root[0] + unit[0] * reach, root[1] + unit[1] * reach],
  }
}

const direction = (degrees: number, length: number): Point => {
  const radians = (degrees * Math.PI) / 180
  return [Math.sin(radians) * length, -Math.cos(radians) * length]
}

/** The figure part way from lowered (0) to lifted (1). */
export function solveFigure(demo: Demo, lift: number): Figure {
  const { lowered: a, lifted: b, bend } = demo
  const hip = mix(a.hip, b.hip, lift)
  const torso = lerp(a.torso, b.torso, lift)
  const shoulder = add(hip, direction(torso, BODY.torso))

  const side = (index: 0 | 1): Side => {
    const offset: Point = index ? DEPTH : [0, 0]
    const target = (pose: Pose, limb: 'hands' | 'feet') =>
      pose[limb][index] ?? add(pose[limb][0], offset)
    const root = { shoulder: add(shoulder, offset), hip: add(hip, offset) }
    const arm = solveLimb(
      root.shoulder,
      mix(target(a, 'hands'), target(b, 'hands'), lift),
      BODY.upperArm,
      BODY.forearm,
      (index && bend.farElbow) || bend.elbow,
    )
    const leg = solveLimb(
      root.hip,
      mix(target(a, 'feet'), target(b, 'feet'), lift),
      BODY.thigh,
      BODY.shin,
      (index && bend.farKnee) || bend.knee,
    )
    return {
      ...root,
      elbow: arm.joint,
      hand: arm.end,
      knee: leg.joint,
      foot: leg.end,
    }
  }

  return {
    head: add(shoulder, direction(torso * 0.8, BODY.neck)),
    near: side(0),
    far: side(1),
  }
}

const PAUSE_SECONDS = 0.7
const LIFT_SECONDS = 1.2

const ease = (t: number) => t * t * (3 - 2 * t)

/** Where a looping rep is after `seconds`, with lowering at the prescribed tempo. */
export function repAt(
  start: Demo['start'],
  seconds: number,
  lowerSeconds: number,
): { lift: number; phase: 'lower' | 'lift' | 'pause' } {
  const moves = [
    { phase: 'lower', length: lowerSeconds, from: 1 },
    { phase: 'lift', length: LIFT_SECONDS, from: 0 },
  ] as const
  const order = start === 'lifted' ? moves : [moves[1], moves[0]]
  let time = seconds % (lowerSeconds + LIFT_SECONDS + 2 * PAUSE_SECONDS)
  for (const move of order) {
    if (time < PAUSE_SECONDS) return { lift: move.from, phase: 'pause' }
    time -= PAUSE_SECONDS
    if (time < move.length) {
      const progress = ease(time / move.length)
      return {
        lift: move.from ? 1 - progress : progress,
        phase: move.phase,
      }
    }
    time -= move.length
  }
  return { lift: order[0].from, phase: 'pause' }
}
