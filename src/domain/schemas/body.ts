import { z } from 'zod'
import { idSchema, timestamps, weightSchema } from './common.ts'

export const bodyWeightSchema = z.strictObject({
  /** `bw-` plus the date, so there is one entry a day and imports match up. */
  id: idSchema,
  date: z.iso.date(),
  weight: weightSchema,
  ...timestamps,
})

export type BodyWeight = z.infer<typeof bodyWeightSchema>
