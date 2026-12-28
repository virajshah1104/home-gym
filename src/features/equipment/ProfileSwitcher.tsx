import { nowIso } from '../../domain/ids.ts'
import { Chips } from '../../ui/Chips.tsx'
import { useAppData } from '../app/appData.ts'

const order = { home: 0, public_gym: 1, custom: 2 }

/** Switches which equipment profile plans are built for. */
export function ProfileSwitcher() {
  const { store, data } = useAppData()
  return (
    <Chips
      label="Equipment"
      hideLabel
      options={[...data.equipmentProfiles]
        .sort((a, b) => order[a.preset] - order[b.preset])
        .map((profile) => ({ value: profile.id, label: profile.name }))}
      value={data.settings.activeEquipmentProfileId}
      onChange={(activeEquipmentProfileId) =>
        void store.settings.save({
          ...data.settings,
          activeEquipmentProfileId,
          updatedAt: nowIso(),
        })
      }
    />
  )
}
