import { z } from 'zod'
import { idSchema, timestamps } from './common.ts'
import { equipmentItemSchema, equipmentProfileSchema } from './equipment.ts'
import { exerciseSchema } from './exercise.ts'
import { planSchema } from './plan.ts'
import { userProfileSchema } from './profile.ts'

export const appSettingsSchema = z.strictObject({
  id: z.literal('app'),
  activeEquipmentProfileId: idSchema,
  /** Position in the workout rotation, shared by all equipment profiles. */
  nextDayIndex: z.number().int().min(0),
  ...timestamps,
})

export const appDataSchema = z.strictObject({
  profile: userProfileSchema.nullable(),
  settings: appSettingsSchema,
  equipmentProfiles: z.array(equipmentProfileSchema).min(1).max(20),
  equipment: z.array(equipmentItemSchema).max(500),
  exercises: z.array(exerciseSchema).max(2000),
  plans: z.array(planSchema).max(20),
})

export const backupSchema = z.strictObject({
  format: z.literal('home-gym-backup'),
  version: z.literal(1),
  exportedAt: z.iso.datetime(),
  data: appDataSchema,
})

export type AppSettings = z.infer<typeof appSettingsSchema>
export type AppData = z.infer<typeof appDataSchema>
export type Backup = z.infer<typeof backupSchema>
