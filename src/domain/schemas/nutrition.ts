import { z } from 'zod'
import { idSchema, timestamps } from './common.ts'
import { keysOf } from './keys.ts'

export const mealSlotLabels = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  snack: 'Snack / post-workout',
  dinner: 'Dinner',
}

export const mealSlotSchema = z.enum(keysOf(mealSlotLabels))
export type MealSlot = z.infer<typeof mealSlotSchema>

export const macrosSchema = z.strictObject({
  calories: z.number().min(0).max(20_000),
  protein: z.number().min(0).max(2000),
  carbs: z.number().min(0).max(4000),
  fat: z.number().min(0).max(2000),
})

/** Daily targets the user typed in, within sensible limits. */
export const targetsSchema = z.strictObject({
  calories: z.number().int().min(1000).max(6000),
  protein: z.number().int().min(20).max(400),
  carbs: z.number().int().min(0).max(1000),
  fat: z.number().int().min(10).max(300),
})

export const nutritionSettingsSchema = z.strictObject({
  id: z.literal('nutrition'),
  /** Null means use the targets worked out from the profile. */
  targets: targetsSchema.nullable(),
  ...timestamps,
})

const servingsSchema = z.number().min(0.25).max(4)

export const plannedMealSchema = z.strictObject({
  slot: mealSlotSchema,
  mealId: idSchema,
  servings: servingsSchema,
})

export const mealPlanSchema = z.strictObject({
  /** The Monday the week starts on, so there is one plan a week. */
  id: z.iso.date(),
  days: z
    .array(
      z.strictObject({
        date: z.iso.date(),
        meals: z.array(plannedMealSchema).max(8),
      }),
    )
    .length(7),
  /** Food IDs ticked off the grocery list. */
  checked: z.array(idSchema).max(300),
  ...timestamps,
})

/** Something eaten. Macros are copied in, so later changes don't rewrite history. */
export const foodLogSchema = z.strictObject({
  /** Date and meal slot, so there is one entry per meal. */
  id: idSchema,
  date: z.iso.date(),
  slot: mealSlotSchema,
  mealId: idSchema,
  name: z.string().min(1).max(120),
  servings: servingsSchema,
  macros: macrosSchema,
  ...timestamps,
})

export type Macros = z.infer<typeof macrosSchema>
export type NutritionSettings = z.infer<typeof nutritionSettingsSchema>
export type PlannedMeal = z.infer<typeof plannedMealSchema>
export type MealPlan = z.infer<typeof mealPlanSchema>
export type FoodLog = z.infer<typeof foodLogSchema>
