import { z } from 'zod'
import { idSchema, timestamps } from './common.ts'
import { slotSchema } from './exercise.ts'

export const prescriptionSchema = z.strictObject({
  sets: z.number().int().min(1).max(10),
  /** Rep range, used when the exercise is counted in reps. */
  reps: z.tuple([z.number().int().min(1), z.number().int().max(100)]),
  /** Hold time, used when the exercise is timed. */
  holdSeconds: z.number().int().min(5).max(600),
  restSeconds: z.number().int().min(0).max(600),
  /** Slow lowering phase, for reps only. */
  lowerSeconds: z.number().int().min(1).max(10).optional(),
})

export const planSlotTemplateSchema = z.strictObject({
  id: idSchema,
  label: z.string().min(1).max(60),
  slot: slotSchema,
  /** Tried in order when nothing in `slot` is possible with the equipment. */
  fallbackSlots: z.array(slotSchema),
  /** Exercise IDs, best first. */
  preferred: z.array(idSchema),
  prescription: prescriptionSchema,
})

export const planTemplateSchema = z.strictObject({
  id: idSchema,
  name: z.string().min(1).max(60),
  /** A rotating queue: the next workout follows the last one done, on any weekday. */
  days: z
    .array(
      z.strictObject({
        id: idSchema,
        name: z.string().min(1).max(60),
        slots: z.array(planSlotTemplateSchema).min(1),
      }),
    )
    .min(1),
})

export const resolvedSlotSchema = z.strictObject({
  ...planSlotTemplateSchema.shape,
  /** Null when nothing is possible with the equipment. */
  exerciseId: idSchema.nullable(),
})

export const planSchema = z.strictObject({
  /** One plan per equipment profile, so this equals the profile ID. */
  id: idSchema,
  templateId: idSchema,
  days: z.array(
    z.strictObject({
      id: idSchema,
      name: z.string().min(1).max(60),
      slots: z.array(resolvedSlotSchema).min(1),
    }),
  ),
  /** Choices the user approved, by plan slot ID. They survive regeneration. */
  pins: z.record(z.string(), idSchema),
  /** The equipment the user last reviewed this plan against. */
  equipmentKey: z.string(),
  ...timestamps,
})

export type Prescription = z.infer<typeof prescriptionSchema>
export type PlanSlotTemplate = z.infer<typeof planSlotTemplateSchema>
export type PlanTemplate = z.infer<typeof planTemplateSchema>
export type ResolvedSlot = z.infer<typeof resolvedSlotSchema>
export type Plan = z.infer<typeof planSchema>
export type PlanDay = Plan['days'][number]
