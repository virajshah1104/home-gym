import { useState } from 'react'
import { capabilitiesOf } from '../../domain/equipment.ts'
import {
  benchPositionLabels,
  capabilityLabels,
  equipmentKindLabels,
  type EquipmentItem,
} from '../../domain/schemas/equipment.ts'
import { keysOf } from '../../domain/schemas/keys.ts'
import { formatWeight, type WeightUnit } from '../../domain/units.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'
import { EquipmentItemForm } from './EquipmentItemForm.tsx'
import { ProfileSwitcher } from './ProfileSwitcher.tsx'

function summary(item: EquipmentItem, unit: WeightUnit): string[] {
  const lines: string[] = []
  if (item.weights?.length) {
    lines.push(
      item.weights
        .map((w) => `${formatWeight(w, unit)}${w.count === 2 ? ' pair' : ` ×${w.count}`}`)
        .join(', '),
    )
  }
  if (item.bands?.length) {
    lines.push(
      item.bands
        .map((b) => (b.resistance ? formatWeight(b.resistance, unit) : b.label))
        .join(', ') + ' bands',
    )
  }
  const extras = [item.hasHandles && 'Handles', item.hasDoorAnchor && 'Door anchor']
  if (extras.some(Boolean)) lines.push(extras.filter(Boolean).join(' · '))
  if (item.benchPositions) {
    lines.push(item.benchPositions.map((p) => benchPositionLabels[p]).join(', '))
  }
  if (item.capabilities?.length) {
    lines.push(item.capabilities.map((c) => capabilityLabels[c]).join(', '))
  }
  if (item.notes) lines.push(item.notes)
  return lines
}

export function EquipmentScreen() {
  const { store, data } = useAppData()
  const profileId = data.settings.activeEquipmentProfileId
  // 'new' while adding, otherwise the ID of the item being edited
  const [editing, setEditing] = useState<string>()
  const unit = data.profile?.units ?? 'lb'
  const toast = useToast()

  const kinds = keysOf(equipmentKindLabels)
  const items = data.equipment
    .filter((item) => item.profileId === profileId)
    .sort(
      (a, b) =>
        kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || a.name.localeCompare(b.name),
    )
  const capabilities = [...capabilitiesOf(items)].map((c) => capabilityLabels[c])

  const save = async (item: EquipmentItem) => {
    await store.equipment.save(item)
    setEditing(undefined)
    toast('Equipment saved')
  }

  const remove = (item: EquipmentItem) => {
    if (!window.confirm(`Remove “${item.name}”?`)) return
    void store.equipment.remove(item.id).then(() => toast('Equipment removed'))
  }

  return (
    <Screen title="Equipment" back={{ to: '/settings', label: 'Settings' }}>
      <ProfileSwitcher />
      <p className="text-muted text-sm">
        You can use: {capabilities.join(', ') || 'bodyweight only'}.
      </p>

      {editing === 'new' ? (
        <Card title="Add equipment">
          <div className="pt-2">
            <EquipmentItemForm
              key={profileId}
              profileId={profileId}
              defaultUnit={unit}
              onSave={save}
              onCancel={() => setEditing(undefined)}
            />
          </div>
        </Card>
      ) : (
        <Button variant="primary" onClick={() => setEditing('new')}>
          Add equipment
        </Button>
      )}

      {items.length === 0 && <Card title="Nothing here">Add what you have.</Card>}
      {items.map((item) => (
        <Card key={item.id} title={item.name}>
          {editing === item.id ? (
            <div className="pt-2">
              <EquipmentItemForm
                item={item}
                profileId={profileId}
                defaultUnit={unit}
                onSave={save}
                onCancel={() => setEditing(undefined)}
              />
            </div>
          ) : (
            <>
              <p className="text-sm">{equipmentKindLabels[item.kind]}</p>
              {summary(item, unit).map((line) => (
                <p key={line} className="text-fg">
                  {line}
                </p>
              ))}
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent inline-flex min-h-11 items-center"
                >
                  Product page ↗
                </a>
              )}
              <div className="mt-2 flex gap-2">
                <Button onClick={() => setEditing(item.id)}>Edit</Button>
                <Button variant="danger" onClick={() => remove(item)}>
                  Remove
                </Button>
              </div>
            </>
          )}
        </Card>
      ))}
    </Screen>
  )
}
