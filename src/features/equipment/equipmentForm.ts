import { describeIssues } from '../../domain/backup.ts'
import { newId } from '../../domain/ids.ts'
import {
  equipmentItemSchema,
  type EquipmentItem,
  type EquipmentKind,
} from '../../domain/schemas/equipment.ts'
import type { WeightUnit } from '../../domain/units.ts'

export interface EquipmentForm {
  kind: EquipmentKind
  name: string
  url: string
  notes: string
  weights: { value: string; unit: WeightUnit; count: number }[]
  bands: { label: string; value: string; unit: WeightUnit }[]
  hasHandles: boolean
  hasDoorAnchor: boolean
  benchPositions: NonNullable<EquipmentItem['benchPositions']>
  capabilities: NonNullable<EquipmentItem['capabilities']>
}

export function formFromItem(item?: EquipmentItem): EquipmentForm {
  return {
    kind: item?.kind ?? 'dumbbells',
    name: item?.name ?? '',
    url: item?.url ?? '',
    notes: item?.notes ?? '',
    weights: item?.weights?.map((w) => ({ ...w, value: String(w.value) })) ?? [],
    bands:
      item?.bands?.map((b) => ({
        label: b.label,
        value: b.resistance ? String(b.resistance.value) : '',
        unit: b.resistance?.unit ?? 'lb',
      })) ?? [],
    hasHandles: item?.hasHandles ?? false,
    hasDoorAnchor: item?.hasDoorAnchor ?? false,
    benchPositions: item?.benchPositions ?? ['flat'],
    capabilities: item?.capabilities ?? [],
  }
}

export function itemFromForm(
  form: EquipmentForm,
  existing: EquipmentItem | undefined,
  profileId: string,
  now: string,
) {
  const { kind } = form
  const parsed = equipmentItemSchema.safeParse({
    // Keeps fields this form doesn't show
    ...existing,
    id: existing?.id ?? newId(),
    profileId,
    kind,
    name: form.name,
    url: form.url.trim() || undefined,
    notes: form.notes.trim() || undefined,
    ...(kind === 'dumbbells' && {
      weights: form.weights
        .filter((w) => w.value)
        .map((w) => ({ value: Number(w.value), unit: w.unit, count: w.count }))
        .sort((a, b) => a.value - b.value),
    }),
    ...(kind === 'resistance_bands' && {
      bands: form.bands
        .filter((b) => b.label.trim() || b.value)
        .map((b) => ({
          label: b.label.trim() || `${b.value} ${b.unit} band`,
          resistance: b.value ? { value: Number(b.value), unit: b.unit } : undefined,
        })),
      hasHandles: form.hasHandles,
      hasDoorAnchor: form.hasDoorAnchor,
    }),
    ...(kind === 'bench' && { benchPositions: form.benchPositions }),
    ...((kind === 'machine' || kind === 'other') && { capabilities: form.capabilities }),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  })
  return parsed.success
    ? ({ ok: true, item: parsed.data } as const)
    : ({ ok: false, error: describeIssues(parsed.error) } as const)
}
