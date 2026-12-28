import { z } from 'zod'
import { weightUnits } from '../units.ts'

export const idSchema = z.string().trim().min(1).max(100)

export const timestamps = {
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
}

export const weightUnitSchema = z.enum(weightUnits)

export const weightSchema = z.strictObject({
  value: z.number().positive().max(2000),
  unit: weightUnitSchema,
})

export const urlSchema = z.url({ protocol: /^https?$/ }).max(2000)
