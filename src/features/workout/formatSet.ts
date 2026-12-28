import type { LoggedSet } from '../../domain/schemas/workout.ts'
import { formatWeight, type WeightUnit } from '../../domain/units.ts'

export function formatSet(set: LoggedSet, units: WeightUnit): string {
  const weight =
    set.weight === null
      ? ''
      : `${formatWeight({ value: set.weight, unit: set.unit }, units)} × `
  return set.durationSeconds === null
    ? `${weight}${set.reps}${weight ? '' : ' reps'}`
    : `${weight}${set.durationSeconds} s`
}
