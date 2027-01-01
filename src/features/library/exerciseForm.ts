import { describeIssues } from '../../domain/backup.ts'
import { newId, slugify } from '../../domain/ids.ts'
import type { Capability } from '../../domain/schemas/equipment.ts'
import type { StoredData } from '../../domain/changes.ts'
import {
  exerciseSchema,
  type Exercise,
  type MovementSlot,
  type Muscle,
} from '../../domain/schemas/exercise.ts'

export interface ExerciseForm {
  name: string
  slot: MovementSlot
  primaryMuscles: Muscle[]
  secondaryMuscles: Muscle[]
  requires: Capability[]
  difficulty: Exercise['difficulty']
  tracking: Exercise['tracking']
  perSide: boolean
  /** One step or mistake per line. */
  cues: string
  mistakes: string
}

export function formFromExercise(exercise?: Exercise): ExerciseForm {
  return {
    name: exercise?.name ?? '',
    slot: exercise?.slot ?? 'squat',
    primaryMuscles: exercise?.primaryMuscles ?? [],
    secondaryMuscles: exercise?.secondaryMuscles ?? [],
    requires: exercise?.requires ?? [],
    difficulty: exercise?.difficulty ?? 'beginner',
    tracking: exercise?.tracking ?? 'reps',
    perSide: exercise?.perSide ?? false,
    cues: exercise?.cues.join('\n') ?? '',
    mistakes: exercise?.mistakes.join('\n') ?? '',
  }
}

const lines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

/** Your own exercises count as reviewed: you wrote them. */
export function exerciseFromForm(
  form: ExerciseForm,
  existing: Exercise | undefined,
  now: string,
): { ok: true; exercise: Exercise } | { ok: false; error: string } {
  if (!form.name.trim()) return { ok: false, error: 'Give the exercise a name.' }
  if (!form.primaryMuscles.length) {
    return { ok: false, error: 'Pick at least one main muscle.' }
  }
  const parsed = exerciseSchema.safeParse({
    ...form,
    id:
      existing?.id ?? `custom-${slugify(form.name).slice(0, 60)}-${newId().slice(0, 6)}`,
    secondaryMuscles: form.secondaryMuscles.filter(
      (muscle) => !form.primaryMuscles.includes(muscle),
    ),
    optional: existing?.optional ?? [],
    cues: lines(form.cues),
    mistakes: lines(form.mistakes),
    demoId: null,
    source: 'custom',
    reviewed: true,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  })
  return parsed.success
    ? { ok: true, exercise: parsed.data }
    : { ok: false, error: `Please check:\n${describeIssues(parsed.error)}` }
}

/** Deleting an exercise that a plan or workout points at would leave gaps. */
export function isExerciseInUse(id: string, data: StoredData): boolean {
  return (
    data.plans.some(
      (plan) =>
        Object.values(plan.pins).includes(id) ||
        plan.days.some((day) => day.slots.some((slot) => slot.exerciseId === id)),
    ) ||
    data.history.sets.some((set) => set.exerciseId === id) ||
    Boolean(data.workout?.session.exercises.some((e) => e.exerciseId === id)) ||
    Boolean(data.workout?.sets.some((set) => set.exerciseId === id))
  )
}
