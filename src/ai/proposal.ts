import { z } from 'zod'
import { idSchema } from '../domain/schemas/common.ts'
import { equipmentDetails, equipmentKindSchema } from '../domain/schemas/equipment.ts'
import { exerciseDetails } from '../domain/schemas/exercise.ts'

const equipmentChanges = z
  .strictObject(equipmentDetails)
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'No changes listed')

const operationSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('add_equipment'),
    item: z.strictObject({ kind: equipmentKindSchema, ...equipmentDetails }),
  }),
  z.strictObject({
    type: z.literal('update_equipment'),
    equipmentId: idSchema,
    changes: equipmentChanges,
  }),
  z.strictObject({
    type: z.literal('add_exercise'),
    /** Lets a later set_plan_slot in the same reply point at this exercise. */
    ref: idSchema,
    // No `reviewed` field: the app always marks AI exercises as unreviewed
    exercise: z.strictObject({
      ...exerciseDetails,
      secondaryMuscles: exerciseDetails.secondaryMuscles.default([]),
      optional: exerciseDetails.optional.default([]),
      tracking: exerciseDetails.tracking.default('reps'),
      perSide: exerciseDetails.perSide.default(false),
      cues: exerciseDetails.cues.default([]),
      mistakes: exerciseDetails.mistakes.default([]),
    }),
  }),
  z.strictObject({
    type: z.literal('set_plan_slot'),
    slotId: idSchema,
    exerciseId: idSchema,
  }),
])

export const aiProposalSchema = z.strictObject({
  format: z.literal('home-gym-proposal'),
  version: z.literal(1),
  summary: z.string().trim().min(1).max(500),
  operations: z.array(operationSchema).min(1).max(20),
})

export type AiProposal = z.infer<typeof aiProposalSchema>
export type AiOperation = AiProposal['operations'][number]
