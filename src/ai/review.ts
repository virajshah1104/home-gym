import type { Write } from '../domain/changes.ts'
import { capabilitiesOf, missingFor } from '../domain/equipment.ts'
import { newId, slugify } from '../domain/ids.ts'
import type { AppData } from '../domain/schemas/backup.ts'
import {
  benchPositionLabels,
  capabilityLabels,
  equipmentItemSchema,
  equipmentKindLabels,
  type EquipmentItem,
} from '../domain/schemas/equipment.ts'
import { slotLabels, type Exercise } from '../domain/schemas/exercise.ts'
import type { Plan } from '../domain/schemas/plan.ts'
import type { AiProposal } from './proposal.ts'

export interface PreviewItem {
  title: string
  lines: string[]
}

export interface ProposalReview {
  /** Anything here blocks approval. */
  errors: string[]
  preview: PreviewItem[]
  writes: Write[]
}

const sameName = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase()

export function describeValue(key: string, value: unknown): string {
  if (value === undefined) return 'none'
  if (key === 'weights') {
    return (value as NonNullable<EquipmentItem['weights']>)
      .map((w) => `${w.count} × ${w.value} ${w.unit}`)
      .join(', ')
  }
  if (key === 'bands') {
    return (value as NonNullable<EquipmentItem['bands']>).map((b) => b.label).join(', ')
  }
  if (key === 'capabilities') {
    return (value as NonNullable<EquipmentItem['capabilities']>)
      .map((c) => capabilityLabels[c])
      .join(', ')
  }
  if (key === 'benchPositions') {
    return (value as NonNullable<EquipmentItem['benchPositions']>)
      .map((p) => benchPositionLabels[p])
      .join(', ')
  }
  return typeof value === 'boolean' ? (value ? 'yes' : 'no') : String(value)
}

function detailLines(record: object, skip: string[]): string[] {
  return Object.entries(record)
    .filter(([key, value]) => value !== undefined && !skip.includes(key))
    .map(([key, value]) => `${key}: ${describeValue(key, value)}`)
}

/**
 * Checks a parsed proposal against the current data and works out the exact writes and
 * the preview. It changes nothing; the app applies `writes` only after approval.
 */
export function reviewProposal(
  proposal: AiProposal,
  data: AppData,
  now: string,
): ProposalReview {
  const profileId = data.settings.activeEquipmentProfileId
  const errors: string[] = []
  const preview: PreviewItem[] = []

  const equipment = new Map(
    data.equipment.filter((e) => e.profileId === profileId).map((e) => [e.id, e]),
  )
  const exercises = new Map(data.exercises.map((e) => [e.id, e]))
  const newRefs = new Map<string, string>()
  const equipmentWrites = new Map<string, Write>()
  const exerciseWrites: Write[] = []
  const stamps = { createdAt: now, updatedAt: now }

  for (const op of proposal.operations) {
    if (op.type === 'add_equipment') {
      const duplicate = [...equipment.values()].some((e) =>
        sameName(e.name, op.item.name),
      )
      if (duplicate) {
        errors.push(`“${op.item.name}” is already in this profile.`)
        continue
      }
      const record: EquipmentItem = { id: newId(), profileId, ...op.item, ...stamps }
      equipment.set(record.id, record)
      equipmentWrites.set(record.id, { table: 'equipment', before: null, after: record })
      preview.push({
        title: `Add equipment: ${record.name}`,
        lines: [
          `type: ${equipmentKindLabels[record.kind]}`,
          ...detailLines(op.item, ['name', 'kind']),
        ],
      })
    } else if (op.type === 'update_equipment') {
      const current = equipment.get(op.equipmentId)
      if (!current) {
        errors.push(`No equipment with ID “${op.equipmentId}” in this profile.`)
        continue
      }
      const updated = equipmentItemSchema.parse({
        ...current,
        ...op.changes,
        updatedAt: now,
      })
      equipment.set(current.id, updated)
      const earlier = equipmentWrites.get(current.id)
      equipmentWrites.set(current.id, {
        table: 'equipment',
        before: earlier ? (earlier.before as EquipmentItem | null) : current,
        after: updated,
      })
      preview.push({
        title: `Update equipment: ${current.name}`,
        lines: Object.entries(op.changes).map(
          ([key, value]) =>
            `${key}: ${describeValue(key, current[key as keyof EquipmentItem])} → ${describeValue(key, value)}`,
        ),
      })
    } else if (op.type === 'add_exercise') {
      const id = `ai-${slugify(op.exercise.name)}`
      const duplicate =
        exercises.has(id) ||
        [...exercises.values()].some((e) => sameName(e.name, op.exercise.name))
      if (duplicate || newRefs.has(op.ref)) {
        errors.push(`“${op.exercise.name}” already exists or reuses a ref.`)
        continue
      }
      const record: Exercise = {
        id,
        ...op.exercise,
        demoId: null,
        source: 'ai',
        reviewed: false,
        ...stamps,
      }
      exercises.set(id, record)
      newRefs.set(op.ref, id)
      exerciseWrites.push({ table: 'exercises', before: null, after: record })
      preview.push({
        title: `Add exercise (unreviewed): ${record.name}`,
        lines: [
          `movement: ${slotLabels[record.slot]}`,
          `needs: ${record.requires.map((c) => capabilityLabels[c]).join(', ') || 'bodyweight only'}`,
          `muscles: ${record.primaryMuscles.join(', ')}`,
          `level: ${record.difficulty}`,
          ...record.cues.map((cue) => `cue: ${cue}`),
          ...record.mistakes.map((mistake) => `mistake: ${mistake}`),
        ],
      })
    }
  }

  const capabilities = capabilitiesOf([...equipment.values()])
  const currentPlan = data.plans.find((plan) => plan.id === profileId)
  let plan: Plan | undefined = currentPlan

  for (const op of proposal.operations) {
    if (op.type !== 'set_plan_slot') continue
    if (!plan) {
      errors.push('This profile has no plan yet. Build one on the Plan tab first.')
      break
    }
    const slot = plan.days.flatMap((d) => d.slots).find((s) => s.id === op.slotId)
    if (!slot) {
      errors.push(`There is no plan slot “${op.slotId}”.`)
      continue
    }
    const exercise = exercises.get(newRefs.get(op.exerciseId) ?? op.exerciseId)
    if (!exercise) {
      errors.push(`Unknown exercise “${op.exerciseId}”.`)
      continue
    }
    if (![slot.slot, ...slot.fallbackSlots].includes(exercise.slot)) {
      errors.push(
        `“${exercise.name}” is a ${slotLabels[exercise.slot]} exercise, not ${slotLabels[slot.slot]}.`,
      )
      continue
    }
    const missing = missingFor(exercise, capabilities)
    if (missing.length) {
      errors.push(
        `“${exercise.name}” needs ${missing.map((c) => capabilityLabels[c]).join(' and ')}.`,
      )
      continue
    }

    const day = plan.days.find((d) => d.slots.some((s) => s.id === op.slotId))!
    preview.push({
      title: `Change plan: ${day.name}, ${slot.label}`,
      lines: [
        `${exercises.get(slot.exerciseId ?? '')?.name ?? 'nothing'} → ${exercise.name}`,
      ],
    })
    plan = {
      ...plan,
      days: plan.days.map((d) => ({
        ...d,
        slots: d.slots.map((s) =>
          s.id === op.slotId ? { ...s, exerciseId: exercise.id } : s,
        ),
      })),
      pins: { ...plan.pins, [op.slotId]: exercise.id },
      updatedAt: now,
    }
  }

  const planWrites: Write[] =
    plan && plan !== currentPlan
      ? [{ table: 'plans', before: currentPlan ?? null, after: plan }]
      : []

  return {
    errors,
    preview,
    writes: [...equipmentWrites.values(), ...exerciseWrites, ...planWrites],
  }
}
