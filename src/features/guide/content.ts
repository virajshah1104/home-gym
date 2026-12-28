import { demos } from '../../data/demos.ts'
import { guides } from '../../data/guides.ts'
import { capabilitiesOf } from '../../domain/equipment.ts'
import {
  capabilityLabels,
  type Capability,
  type EquipmentItem,
} from '../../domain/schemas/equipment.ts'
import type { Exercise } from '../../domain/schemas/exercise.ts'
import { formatWeight, type WeightUnit } from '../../domain/units.ts'

/** Unreviewed exercises never get a drawing, so nothing looks checked when it isn't. */
export const demoFor = (exercise: Exercise) =>
  exercise.reviewed ? demos.get(exercise.demoId ?? exercise.id) : undefined

export const guideFor = (exercise: Exercise) =>
  exercise.source === 'builtin' ? guides.get(exercise.id) : undefined

const benchSettings = {
  flat: 'Set the backrest flat',
  incline: 'Set the backrest to a low incline, about 30°',
  upright: 'Set the backrest upright',
}

/** The items in this equipment profile that the exercise uses, and how to set them. */
export function gearFor(
  exercise: Exercise,
  items: EquipmentItem[],
  units: WeightUnit,
): { name: string; note?: string }[] {
  const gear = new Map<string, { name: string; note?: string }>()

  const noteFor = (capability: Capability, item: EquipmentItem) => {
    if (capability === 'bench') return benchSettings.flat
    if (capability === 'incline_bench') {
      return benchSettings[guideFor(exercise)?.bench ?? 'incline']
    }
    if (capability === 'band_anchor') return 'Use it to anchor the band'
    if (capability === 'dumbbells' && item.weights?.length) {
      return `You have ${item.weights.map((w) => formatWeight(w, units)).join(', ')}`
    }
  }

  for (const capability of [...exercise.requires, ...exercise.optional]) {
    const item = items.find((i) => capabilitiesOf([i]).has(capability))
    if (item) {
      const note = noteFor(capability, item) ?? gear.get(item.id)?.note
      gear.set(item.id, { name: item.name, note })
    } else if (exercise.requires.includes(capability)) {
      gear.set(capability, {
        name: capabilityLabels[capability],
        note: 'Not in this equipment profile',
      })
    }
  }
  return [...gear.values()]
}
