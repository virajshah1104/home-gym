import { z } from 'zod'
import { idSchema, timestamps, weightSchema, weightUnitSchema } from './common.ts'
import { slotSchema } from './exercise.ts'
import { prescriptionSchema } from './plan.ts'

const timerShape = { startedAt: z.iso.datetime(), endsAt: z.iso.datetime() }
const repsSchema = z.number().int().min(1).max(1000)
const secondsSchema = z.number().int().min(1).max(3600)
const notesSchema = z.string().max(500)

/** A plan slot as it was when the workout started, plus any swaps made since. */
export const sessionExerciseSchema = z.strictObject({
  slotId: idSchema,
  label: z.string().min(1).max(60),
  slot: slotSchema,
  fallbackSlots: z.array(slotSchema),
  exerciseId: idSchema,
  prescription: prescriptionSchema,
})

/** Stepper values and notes chosen for the next set but not logged yet. */
export const setDraftSchema = z.strictObject({
  /** Null means no weight. Absent means use the suggestion. */
  weight: weightSchema.nullable().optional(),
  reps: repsSchema.optional(),
  seconds: secondsSchema.optional(),
  notes: notesSchema.optional(),
})

export const workoutSessionSchema = z.strictObject({
  id: idSchema,
  planDayId: idSchema,
  dayName: z.string().min(1).max(60),
  activeGymProfileId: idSchema,
  status: z.enum(['in_progress', 'completed', 'discarded']),
  startedAt: z.iso.datetime(),
  completedAt: z.iso.datetime().nullable(),
  exercises: z.array(sessionExerciseSchema).min(1).max(30),
  currentIndex: z.number().int().min(0),
  /** Timers are stored as timestamps so they survive the app being closed. */
  rest: z.strictObject(timerShape).nullable(),
  hold: z.strictObject({ ...timerShape, slotId: idSchema }).nullable(),
  drafts: z.record(z.string(), setDraftSchema),
  ...timestamps,
})

export const loggedSetSchema = z
  .strictObject({
    id: idSchema,
    sessionId: idSchema,
    slotId: idSchema,
    exerciseId: idSchema,
    /** Counts within the plan slot, even if the exercise is swapped part way. */
    setNumber: z.number().int().min(1).max(100),
    weight: z.number().positive().max(2000).nullable(),
    unit: weightUnitSchema,
    reps: repsSchema.nullable(),
    durationSeconds: secondsSchema.nullable(),
    completedAt: z.iso.datetime(),
    notes: notesSchema.optional(),
    ...timestamps,
  })
  .refine((set) => set.reps !== null || set.durationSeconds !== null, {
    message: 'A set needs reps or a time',
  })

export type SessionExercise = z.infer<typeof sessionExerciseSchema>
export type SetDraft = z.infer<typeof setDraftSchema>
export type WorkoutSession = z.infer<typeof workoutSessionSchema>
export type LoggedSet = z.infer<typeof loggedSetSchema>
