import { z } from 'zod'
import { idSchema, timestamps, weightSchema, weightUnitSchema } from './common.ts'
import { keysOf } from './keys.ts'

export const goalLabels = {
  build_muscle: 'Build muscle',
  lose_fat: 'Lose fat',
  recomposition: 'Build muscle and lose fat',
  strength: 'Get stronger',
  general_fitness: 'General fitness',
}

export const experienceLabels = {
  beginner: 'Beginner (under 6 months)',
  intermediate: 'Intermediate (6 months to 2 years)',
  advanced: 'Advanced (over 2 years)',
}

export const sexLabels = {
  female: 'Female',
  male: 'Male',
  unspecified: 'Prefer not to say',
}

export const dietPatternLabels = {
  no_preference: 'No preference',
  vegetarian: 'Vegetarian',
  eggetarian: 'Vegetarian plus eggs',
  vegan: 'Vegan',
  non_vegetarian: 'Non-vegetarian',
}

export const cuisineLabels = {
  any: 'Any cuisine',
  indian: 'Mostly Indian',
}

/** What a store is best for, which decides where ingredients go by default. */
export const storeKindLabels = {
  indian: 'Indian grocery',
  specialty: 'Specialty / health food',
  supermarket: 'Supermarket',
  other: 'Anything else',
}

export const storeSchema = z.strictObject({
  id: idSchema,
  name: z.string().trim().min(1).max(40),
  kind: z.enum(keysOf(storeKindLabels)),
})

export const shoppingSchema = z.strictObject({
  /** Your own note, such as the town you shop in. */
  area: z.string().trim().max(60).optional(),
  stores: z.array(storeSchema).max(8),
  /** Food ID to store ID, for items you moved. */
  itemStores: z.record(z.string(), idSchema),
})

export const userProfileSchema = z.strictObject({
  id: z.literal('user'),
  ...timestamps,
  displayName: z.string().trim().max(60).optional(),
  units: weightUnitSchema,
  body: z.strictObject({
    heightCm: z.number().min(90).max(260).optional(),
    weight: weightSchema.optional(),
    birthYear: z.number().int().min(1900).max(2100).optional(),
    sex: z.enum(keysOf(sexLabels)).optional(),
  }),
  goal: z.enum(keysOf(goalLabels)),
  experience: z.enum(keysOf(experienceLabels)),
  health: z.strictObject({
    hasLimitations: z.boolean(),
    notes: z.string().max(1000),
  }),
  schedule: z.strictObject({
    daysPerWeek: z.number().int().min(1).max(7),
    sessionMinutes: z.number().int().min(15).max(180),
    flexible: z.boolean(),
  }),
  /** Used by nutrition features later. */
  diet: z
    .strictObject({
      pattern: z.enum(keysOf(dietPatternLabels)),
      cuisine: z.enum(keysOf(cuisineLabels)),
      /** Overrides what the pattern implies about eggs. */
      eggs: z.boolean().optional(),
    })
    .optional(),
  shopping: shoppingSchema.optional(),
})

export type Store = z.infer<typeof storeSchema>
export type StoreKind = Store['kind']
export type Shopping = z.infer<typeof shoppingSchema>
export type UserProfile = z.infer<typeof userProfileSchema>
export type Experience = UserProfile['experience']
