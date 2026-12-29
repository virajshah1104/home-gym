import { Chips } from '../../ui/Chips.tsx'
import { gymName, useGyms } from './useGyms.ts'

/** Switches which equipment profile plans are built for. */
export function ProfileSwitcher() {
  const { profiles, activeId, select } = useGyms()
  return (
    <Chips
      label="Equipment"
      hideLabel
      options={profiles.map((profile) => ({
        value: profile.id,
        label: gymName(profile),
      }))}
      value={activeId}
      onChange={(id) => void select(id)}
    />
  )
}
