import type { Capability, EquipmentItem } from './schemas/equipment.ts'
import type { Exercise } from './schemas/exercise.ts'

function itemCapabilities(item: EquipmentItem): Capability[] {
  switch (item.kind) {
    case 'dumbbells':
      return item.weights?.length === 0 ? [] : ['dumbbells']
    case 'resistance_bands':
      return item.hasDoorAnchor ? ['bands', 'band_anchor'] : ['bands']
    case 'bench': {
      const positions = item.benchPositions ?? ['flat']
      const capabilities: Capability[] = []
      if (positions.includes('flat')) capabilities.push('bench')
      if (positions.includes('incline') || positions.includes('upright')) {
        capabilities.push('incline_bench')
      }
      if (positions.includes('decline')) capabilities.push('decline_bench')
      return capabilities
    }
    case 'mat':
      return ['mat']
    case 'pull_up_bar':
      return ['pull_up_bar', 'band_anchor']
    case 'barbell':
      return ['barbell']
    case 'squat_rack':
      return ['squat_rack', 'band_anchor']
    case 'cable_station':
      return ['cable', 'band_anchor']
    case 'kettlebell':
      return ['kettlebell']
    case 'machine':
    case 'other':
      return []
  }
}

/** What the given equipment makes possible, including anything ticked by hand. */
export function capabilitiesOf(items: EquipmentItem[]): Set<Capability> {
  return new Set(
    items.flatMap((item) => [...itemCapabilities(item), ...(item.capabilities ?? [])]),
  )
}

export function missingFor(
  exercise: Pick<Exercise, 'requires'>,
  capabilities: ReadonlySet<Capability>,
): Capability[] {
  return exercise.requires.filter((capability) => !capabilities.has(capability))
}

export function equipmentKey(capabilities: ReadonlySet<Capability>): string {
  return [...capabilities].sort().join(',')
}
