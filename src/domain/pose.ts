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
  /** Head angle, if it shouldn't just follow the torso. */
  neck?: number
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
  /**
   * Move arms by turning the joints, for curls and reaches. Otherwise hands travel in
   * a straight line, which keeps them planted or on a pressing path.
   */
  swingArms?: boolean
  /** Lift into position and stay there, for timed exercises. */
  hold?: boolean
  /** Words for the two movements, instead of "Lower" and "Lift". */
  labels?: { lower: string; lift: string }
  /** From the ankle to the toes. */
  toes?: [Point, Point?]
  bench?: { pads: [Point, Point][]; legs: Point[] }
  /** Where the mat starts and ends along the floor. */
  mat?: [number, number]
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

const angleOf = (from: Point, to: Point) =>
  (Math.atan2(to[0] - from[0], from[1] - to[1]) * 180) / Math.PI

/** Turns from one angle to another the short way round. */
const turn = (from: number, to: number, t: number) =>
  from + (((((to - from + 540) % 360) + 360) % 360) - 180) * t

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
    const elbowTowards = (index && bend.farElbow) || bend.elbow
    const reach = (from: Point, to: Point) =>
      solveLimb(from, to, BODY.upperArm, BODY.forearm, elbowTowards)

    const swing = () => {
      const [start, end] = [a, b].map((pose) => {
        const from = add(add(pose.hip, direction(pose.torso, BODY.torso)), offset)
        const { joint, end } = reach(from, target(pose, 'hands'))
        return { upper: angleOf(from, joint), lower: angleOf(joint, end) }
      })
      const joint = add(
        root.shoulder,
        direction(turn(start.upper, end.upper, lift), BODY.upperArm),
      )
      return {
        joint,
        end: add(joint, direction(turn(start.lower, end.lower, lift), BODY.forearm)),
      }
    }

    const arm = demo.swingArms
      ? swing()
      : reach(root.shoulder, mix(target(a, 'hands'), target(b, 'hands'), lift))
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

  const neck = lerp(a.neck ?? a.torso * 0.8, b.neck ?? b.torso * 0.8, lift)
  return {
    head: add(shoulder, direction(neck, BODY.neck)),
    near: side(0),
    far: side(1),
  }
}

const PAUSE_SECONDS = 0.7
const LIFT_SECONDS = 1.2
const HOLD_SECONDS = 3

const ease = (t: number) => t * t * (3 - 2 * t)

export type Phase = 'lower' | 'lift' | 'hold' | 'pause'

/**
 * Where a looping rep is after `seconds`, with lowering at the prescribed tempo. A
 * hold lifts, stays, then comes down.
 */
export function repAt(
  { start, hold }: Pick<Demo, 'start' | 'hold'>,
  seconds: number,
  lowerSeconds: number,
): { lift: number; phase: Phase } {
  const lower = {
    phase: 'lower',
    length: hold ? LIFT_SECONDS : lowerSeconds,
    from: 1,
    to: 0,
  } as const
  const lift = { phase: 'lift', length: LIFT_SECONDS, from: 0, to: 1 } as const
  const pause = (at: number) =>
    ({ phase: 'pause', length: PAUSE_SECONDS, from: at, to: at }) as const

  const steps = hold
    ? [
        pause(0),
        lift,
        { phase: 'hold', length: HOLD_SECONDS, from: 1, to: 1 } as const,
        lower,
      ]
    : start === 'lifted'
      ? [pause(1), lower, pause(0), lift]
      : [pause(0), lift, pause(1), lower]

  let time = seconds % steps.reduce((total, step) => total + step.length, 0)
  for (const step of steps) {
    if (time < step.length) {
      return {
        lift: lerp(step.from, step.to, ease(time / step.length)),
        phase: step.phase,
      }
    }
    time -= step.length
  }
  return { lift: steps[0].from, phase: 'pause' }
}
