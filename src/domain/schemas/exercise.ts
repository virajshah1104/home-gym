import { z } from 'zod'
import { idSchema, timestamps } from './common.ts'
import { capabilitySchema } from './equipment.ts'
import { keysOf } from './keys.ts'

export const slotLabels = {
  squat: 'Squat',
  hinge: 'Hinge',
  lunge: 'Lunge',
  horizontal_push: 'Horizontal push',
  vertical_push: 'Vertical push',
  horizontal_pull: 'Horizontal pull',
  vertical_pull: 'Vertical pull',
  arms: 'Arms',
  core: 'Core',
}

export const muscleLabels = {
  chest: 'Chest',
  front_delts: 'Front shoulders',
  side_delts: 'Side shoulders',
  rear_delts: 'Rear shoulders',
  triceps: 'Triceps',
  biceps: 'Biceps',
  forearms: 'Forearms',
  lats: 'Lats',
  upper_back: 'Upper back',
  lower_back: 'Lower back',
  abs: 'Abs',
  obliques: 'Obliques',
  glutes: 'Glutes',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
}

export type Muscle = keyof typeof muscleLabels

export const muscleGroups: Record<string, { label: string; muscles: Muscle[] }> = {
  chest: { label: 'Chest', muscles: ['chest'] },
  back: { label: 'Back', muscles: ['lats', 'upper_back', 'lower_back'] },
  shoulders: { label: 'Shoulders', muscles: ['front_delts', 'side_delts', 'rear_delts'] },
  arms: { label: 'Arms', muscles: ['biceps', 'triceps', 'forearms'] },
  core: { label: 'Core', muscles: ['abs', 'obliques'] },
  legs: { label: 'Legs', muscles: ['quads', 'hamstrings', 'calves'] },
  glutes: { label: 'Glutes', muscles: ['glutes'] },
}

export const difficultyLabels = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

export const slotSchema = z.enum(keysOf(slotLabels))
export const muscleSchema = z.enum(keysOf(muscleLabels))
export type MovementSlot = z.infer<typeof slotSchema>

/** Everything about an exercise that a person, or an AI proposal, can fill in. */
export const exerciseDetails = {
  name: z.string().trim().min(1).max(80),
  slot: slotSchema,
  primaryMuscles: z.array(muscleSchema).min(1).max(6),
  secondaryMuscles: z.array(muscleSchema).max(8),
  /** Every one of these must be available. Empty means bodyweight only. */
  requires: z.array(capabilitySchema).max(6),
  optional: z.array(capabilitySchema).max(6),
  difficulty: z.enum(keysOf(difficultyLabels)),
  /** Whether sets are counted in reps or held for time. */
  tracking: z.enum(['reps', 'duration']),
  /** Reps or time are done on each side in turn. */
  perSide: z.boolean(),
  // Form guidance, filled in during Phase 3
  cues: z.array(z.string().max(300)).max(10),
  mistakes: z.array(z.string().max(300)).max(10),
}

export const exerciseSchema = z.strictObject({
  id: idSchema,
  ...exerciseDetails,
  /** ID of a bundled demo drawing. Never markup, so it is safe to import. */
  demoId: idSchema.nullable(),
  source: z.enum(['builtin', 'custom', 'ai']),
  reviewed: z.boolean(),
  ...timestamps,
})

export type Exercise = z.infer<typeof exerciseSchema>
