import type { Capability, EquipmentItem } from './schemas/equipment.ts'
import type { Exercise } from './schemas/exercise.ts'
import { toUnit, type Weight, type WeightUnit } from './units.ts'

/** How the weight for an exercise is picked. */
export type Load =
  | { kind: 'none' }
  /** Fixed choices, lightest first: owned dumbbells or band combinations. */
  | { kind: 'options'; weights: Weight[]; bands: boolean }
  /** Plates, stacks and kettlebells: any multiple of `step`. */
  | { kind: 'step'; step: number; unit: WeightUnit }

const stepped: Capability[] = [
  'barbell',
  'cable',
  'row_machine',
  'lat_pulldown',
  'chest_press_machine',
  'shoulder_press_machine',
  'leg_press',
  'leg_extension',
  'leg_curl',
  'kettlebell',
]

/** Bands on handles can be clipped together, so every combination is a choice. */
function bandWeights(items: EquipmentItem[], units: WeightUnit): Weight[] {
  const totals = items
    .filter((item) => item.kind === 'resistance_bands')
    .flatMap((item) => {
      const owned = (item.bands ?? []).flatMap((band) =>
        band.resistance ? [toUnit(band.resistance, units)] : [],
      )
      if (!item.hasHandles || owned.length > 10) return owned
      const sums = new Set([0])
      for (const value of owned) {
        for (const sum of [...sums]) sums.add(Math.round((sum + value) * 10) / 10)
      }
      sums.delete(0)
      return [...sums]
    })
  return [...new Set(totals)]
    .sort((a, b) => a - b)
    .map((value) => ({ value, unit: units }))
}

export function loadFor(
  exercise: Pick<Exercise, 'requires'>,
  items: EquipmentItem[],
  units: WeightUnit,
): Load {
  const needs = (capability: Capability) => exercise.requires.includes(capability)
  const step: Load = { kind: 'step', step: units === 'kg' ? 2.5 : 5, unit: units }

  if (needs('bands')) {
    const weights = bandWeights(items, units)
    return weights.length ? { kind: 'options', weights, bands: true } : { kind: 'none' }
  }
  if (needs('dumbbells')) {
    const owned = items
      .filter((item) => item.kind === 'dumbbells')
      .flatMap((item) => item.weights ?? [])
      .map(({ value, unit }) => ({ value, unit }))
      .sort((a, b) => toUnit(a, units) - toUnit(b, units))
    const weights = owned.filter(
      (w, i) => i === 0 || toUnit(w, units) !== toUnit(owned[i - 1], units),
    )
    return weights.length ? { kind: 'options', weights, bands: false } : step
  }
  return stepped.some(needs) ? step : { kind: 'none' }
}

/** The closest choice to an earlier weight, or a sensible first one. */
export function fitWeight(load: Load, previous: Weight | null): Weight | null {
  if (load.kind === 'none') return null
  if (load.kind === 'step') {
    return previous ? { value: toUnit(previous, load.unit), unit: load.unit } : null
  }
  if (!previous) return load.weights[0]
  const unit = load.weights[0].unit
  const target = toUnit(previous, unit)
  return load.weights.reduce((best, weight) =>
    Math.abs(toUnit(weight, unit) - target) < Math.abs(toUnit(best, unit) - target)
      ? weight
      : best,
  )
}

export function stepWeight(
  load: Load,
  current: Weight | null,
  direction: 1 | -1,
): Weight | null {
  if (load.kind === 'none') return null
  if (load.kind === 'options') {
    if (!current) return load.weights[0]
    const unit = load.weights[0].unit
    const value = toUnit(current, unit)
    const heavier = load.weights.find((w) => toUnit(w, unit) > value)
    const lighter = load.weights.findLast((w) => toUnit(w, unit) < value)
    return (direction > 0 ? heavier : lighter) ?? current
  }
  const value = current ? toUnit(current, load.unit) : 0
  const steps = value / load.step
  const next =
    load.step *
    (direction > 0 ? Math.floor(steps + 1e-6) + 1 : Math.ceil(steps - 1e-6) - 1)
  return next > 0 ? { value: next, unit: load.unit } : null
}
