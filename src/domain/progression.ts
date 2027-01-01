import type { LoggedSet } from './schemas/workout.ts'
import type { Exercise } from './schemas/exercise.ts'
import type { Prescription } from './schemas/plan.ts'
import { stepWeight, type Load } from './load.ts'
import { formatWeight, toUnit, type Weight, type WeightUnit } from './units.ts'

/**
 * A suggestion from how the last workout went for this exercise. It is only text: the
 * steppers are left as they were, so the user decides.
 */
export function progressionHint({
  previous,
  prescription,
  exercise,
  load,
  units,
}: {
  /** The sets from the last completed workout that did this exercise. */
  previous: LoggedSet[]
  prescription: Prescription
  exercise: Pick<Exercise, 'tracking' | 'requires'>
  load: Load
  units: WeightUnit
}): string | null {
  if (!previous.length) return null
  const allSets = previous.length >= prescription.sets

  if (exercise.tracking === 'duration') {
    const held = previous.map((set) => set.durationSeconds ?? 0)
    const shortest = Math.min(...held)
    if (!allSets || shortest < prescription.holdSeconds) {
      return `Aim for ${prescription.holdSeconds} s on every set.`
    }
    return `Held every set last time. Try ${shortest + 5} s.`
  }

  const reps = previous.map((set) => set.reps ?? 0)
  const fewest = Math.min(...reps)
  const [low, high] = prescription.reps

  // The heaviest weight used last time, which is what the next step builds on
  const weights = previous.flatMap((set) =>
    set.weight === null ? [] : [{ value: set.weight, unit: set.unit }],
  )
  const heaviest = weights.reduce<Weight | null>(
    (best, w) => (!best || toUnit(w, units) > toUnit(best, units) ? w : best),
    null,
  )

  if (fewest < low) {
    return `Stay ${heaviest ? 'at this weight' : 'here'} and aim for ${low}+ reps on every set.`
  }
  if (!allSets || fewest < high) {
    return `Try +1 rep per set, up to ${high}.`
  }

  const slower = (prescription.lowerSeconds ?? 2) + 1
  const done = `Hit ${high} reps on every set.`
  // Bands on an assisted pull-up help you, so progress means using less of them
  if (exercise.requires.includes('bands') && exercise.requires.includes('pull_up_bar')) {
    return `${done} Try a lighter band for less help.`
  }
  if (heaviest && load.kind !== 'none') {
    const next = stepWeight(load, heaviest, 1)
    if (next && toUnit(next, units) > toUnit(heaviest, units)) {
      const what = load.kind === 'options' && load.bands ? 'band step' : 'weight'
      return `${done} Try the next ${what}: ${formatWeight(next, units)} for ${low}+ reps.`
    }
    return `${done} You’re at your heaviest, so lower more slowly (${slower} s).`
  }
  return `${done} Lower more slowly (${slower} s) or add a rep.`
}
