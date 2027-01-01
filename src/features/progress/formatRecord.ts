import type { PersonalRecord, RecordKind } from '../../domain/records.ts'
import { estimatedMax } from '../../domain/records.ts'
import { convertWeight, formatWeight, type WeightUnit } from '../../domain/units.ts'
import { formatSet } from '../workout/formatSet.ts'

export const recordLabels: Record<RecordKind, string> = {
  weight: 'Heaviest weight',
  reps: 'Most reps',
  orm: 'Best estimated 1RM',
  hold: 'Longest hold',
}

export function formatMax(kg: number, units: WeightUnit): string {
  const value = Math.round(convertWeight(kg, 'kg', units))
  return `${value} ${units}`
}

export function describeRecord(record: PersonalRecord, units: WeightUnit): string {
  const { kind, set } = record
  const label = recordLabels[kind]
  if (kind === 'orm' && set.weight !== null && set.reps !== null) {
    const kg = convertWeight(set.weight, set.unit, 'kg')
    return `${label}: ${formatMax(estimatedMax(kg, set.reps), units)}`
  }
  if (kind === 'weight' && set.weight !== null) {
    return `${label}: ${formatWeight({ value: set.weight, unit: set.unit }, units)}`
  }
  return `${label}: ${formatSet(set, units)}`
}
