import { nowIso } from '../../domain/ids.ts'
import type { EquipmentProfile } from '../../domain/schemas/equipment.ts'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'

const order = { home: 0, public_gym: 1, custom: 2 }

export const gymName = (profile: EquipmentProfile) =>
  profile.preset === 'home' && profile.name === 'Home' ? 'Home Gym' : profile.name

/** The equipment profiles, and switching which one plans are built for. */
export function useGyms() {
  const { store, data } = useAppData()
  const toast = useToast()
  const activeId = data.settings.activeEquipmentProfileId
  const profiles = [...data.equipmentProfiles].sort(
    (a, b) => order[a.preset] - order[b.preset],
  )

  const select = async (id: string) => {
    const next = profiles.find((p) => p.id === id)
    if (!next || id === activeId) return
    await store.settings.save({
      ...data.settings,
      activeEquipmentProfileId: id,
      updatedAt: nowIso(),
    })
    toast(`Switched to ${gymName(next)}`)
  }

  return { profiles, activeId, active: profiles.find((p) => p.id === activeId)!, select }
}
