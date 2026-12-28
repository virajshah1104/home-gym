import { equipmentKey, missingFor } from './equipment.ts'
import type { Capability } from './schemas/equipment.ts'
import type { Exercise } from './schemas/exercise.ts'
import type {
  Plan,
  PlanSlotTemplate,
  PlanTemplate,
  ResolvedSlot,
} from './schemas/plan.ts'
import type { Experience } from './schemas/profile.ts'

const levels: Record<Experience, number> = { beginner: 0, intermediate: 1, advanced: 2 }

export interface PlanInputs {
  exercises: Exercise[]
  capabilities: ReadonlySet<Capability>
  experience: Experience
  pins?: Record<string, string>
}

/**
 * Picks an exercise for one slot: the approved pin, then the template's preferences,
 * then anything else reviewed that fits. Harder exercises than the user's experience
 * are used only when nothing else works.
 */
function pickExercise(
  slot: PlanSlotTemplate,
  inputs: PlanInputs,
  used: ReadonlySet<string>,
): Exercise | undefined {
  const byId = new Map(inputs.exercises.map((exercise) => [exercise.id, exercise]))
  const possible = (exercise: Exercise | undefined): exercise is Exercise =>
    exercise !== undefined && missingFor(exercise, inputs.capabilities).length === 0

  const pinned = byId.get(inputs.pins?.[slot.id] ?? '')
  if (possible(pinned)) return pinned

  const suitable = (exercise: Exercise) =>
    levels[exercise.difficulty] <= levels[inputs.experience]
  const slots = [slot.slot, ...slot.fallbackSlots]

  const preferred = slot.preferred.map((id) => byId.get(id)).filter(possible)
  const others = slots.flatMap((movement) =>
    inputs.exercises
      .filter((e) => e.slot === movement && e.reviewed && possible(e))
      .sort((a, b) => levels[a.difficulty] - levels[b.difficulty]),
  )
  const candidates = [...new Set([...preferred, ...others])]

  // Avoid repeating an exercise within the rotation when there is a choice
  return (
    candidates.find((e) => suitable(e) && !used.has(e.id)) ??
    candidates.find(suitable) ??
    candidates.find((e) => !used.has(e.id)) ??
    candidates[0]
  )
}

function resolveSlot(
  slot: PlanSlotTemplate,
  inputs: PlanInputs,
  used: Set<string>,
): ResolvedSlot {
  const exercise = pickExercise(slot, inputs, used)
  if (exercise) used.add(exercise.id)
  return { ...slot, exerciseId: exercise?.id ?? null }
}

export function generatePlan(
  template: PlanTemplate,
  inputs: PlanInputs & { equipmentProfileId: string; now: string; previous?: Plan },
): Plan {
  const used = new Set<string>()
  const pins = inputs.pins ?? inputs.previous?.pins ?? {}
  const withPins = { ...inputs, pins }
  return {
    id: inputs.equipmentProfileId,
    templateId: template.id,
    days: template.days.map((day) => ({
      id: day.id,
      name: day.name,
      slots: day.slots.map((slot) => resolveSlot(slot, withPins, used)),
    })),
    pins,
    equipmentKey: equipmentKey(inputs.capabilities),
    createdAt: inputs.previous?.createdAt ?? inputs.now,
    updatedAt: inputs.now,
  }
}

export interface PlanChange {
  dayName: string
  slotId: string
  label: string
  from: string | null
  to: string | null
}

export function diffPlans(current: Plan, next: Plan): PlanChange[] {
  const before = new Map(
    current.days.flatMap((day) => day.slots.map((slot) => [slot.id, slot.exerciseId])),
  )
  return next.days.flatMap((day) =>
    day.slots
      .filter((slot) => before.get(slot.id) !== slot.exerciseId)
      .map((slot) => ({
        dayName: day.name,
        slotId: slot.id,
        label: slot.label,
        from: before.get(slot.id) ?? null,
        to: slot.exerciseId,
      })),
  )
}

/** Puts the user's choice in a slot and keeps it through regeneration. */
export function pinExercise(
  plan: Plan,
  slotId: string,
  exerciseId: string,
  now: string,
): Plan {
  return {
    ...plan,
    days: plan.days.map((day) => ({
      ...day,
      slots: day.slots.map((slot) =>
        slot.id === slotId ? { ...slot, exerciseId } : slot,
      ),
    })),
    pins: { ...plan.pins, [slotId]: exerciseId },
    updatedAt: now,
  }
}

export function dayAt(plan: Plan, index: number) {
  return plan.days[index % plan.days.length]
}
