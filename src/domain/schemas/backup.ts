import { z } from 'zod'
import { idSchema, timestamps } from './common.ts'
import { equipmentItemSchema, equipmentProfileSchema } from './equipment.ts'
import { exerciseSchema } from './exercise.ts'
import { planSchema } from './plan.ts'
import { userProfileSchema } from './profile.ts'
import { loggedSetSchema, workoutSessionSchema } from './workout.ts'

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

/** App data plus workout history, which version 1 backups don't have. */
export const backupDataSchema = z.strictObject({
  ...appDataSchema.shape,
  sessions: z.array(workoutSessionSchema).max(20_000).default([]),
  sets: z.array(loggedSetSchema).max(500_000).default([]),
})

export const backupSchema = z.strictObject({
  format: z.literal('home-gym-backup'),
  version: z.literal([1, 2]),
  exportedAt: z.iso.datetime(),
  data: backupDataSchema,
})

export type AppSettings = z.infer<typeof appSettingsSchema>
export type AppData = z.infer<typeof appDataSchema>
export type BackupData = z.infer<typeof backupDataSchema>
export type Backup = z.infer<typeof backupSchema>
