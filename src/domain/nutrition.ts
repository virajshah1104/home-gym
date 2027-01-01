import { mealSlotLabels, type MealPlan, type MealSlot } from './schemas/nutrition.ts'
import type { Macros, PlannedMeal } from './schemas/nutrition.ts'
import type { BodyWeight } from './schemas/body.ts'
import type { UserProfile } from './schemas/profile.ts'
import { addDays } from './dates.ts'
import { keysOf } from './schemas/keys.ts'
import { convertWeight } from './units.ts'

export const aisleLabels = {
  produce: 'Produce',
  protein: 'Dairy & protein',
  pantry: 'Pantry & spices',
}
export type Aisle = keyof typeof aisleLabels

export interface Food {
  name: string
  /** Macros are per 100 g or 100 ml, or for one piece. */
  per: 'g' | 'ml' | 'piece'
  calories: number
  protein: number
  carbs: number
  fat: number
  aisle: Aisle
  animal?: 'dairy' | 'egg'
}
export type Foods = Readonly<Record<string, Food>>

export interface Meal {
  id: string
  name: string
  slots: MealSlot[]
  /** Food ID to amount for one serving. */
  ingredients: Record<string, number>
  /** Pantry basics to check you have. */
  seasoning: string[]
  prep: string
}

export interface Diet {
  eggs: boolean
  dairy: boolean
}

/** Meals are vegetarian. The diet pattern decides about eggs and dairy. */
export function dietFor(profile: Pick<UserProfile, 'diet'> | null): Diet {
  const pattern = profile?.diet?.pattern
  return {
    eggs: pattern === 'eggetarian' || pattern === 'non_vegetarian',
    dairy: pattern !== 'vegan',
  }
}

export function isAllowed(meal: Meal, foods: Foods, diet: Diet): boolean {
  return Object.keys(meal.ingredients).every((id) => {
    const animal = foods[id]?.animal
    return animal === undefined || (animal === 'egg' ? diet.eggs : diet.dairy)
  })
}

const zero = (): Macros => ({ calories: 0, protein: 0, carbs: 0, fat: 0 })

export function sumMacros(list: Macros[]): Macros {
  const total = list.reduce((sum, m) => {
    for (const key of keysOf(sum)) sum[key] += m[key]
    return sum
  }, zero())
  for (const key of keysOf(total)) total[key] = Math.round(total[key])
  return total
}

export function mealMacros(meal: Meal, foods: Foods, servings = 1): Macros {
  return sumMacros(
    Object.entries(meal.ingredients).map(([id, amount]) => {
      const food = foods[id]
      const times = (servings * amount) / (food.per === 'piece' ? 1 : 100)
      return {
        calories: food.calories * times,
        protein: food.protein * times,
        carbs: food.carbs * times,
        fat: food.fat * times,
      }
    }),
  )
}

/** The latest weigh-in, else the weight from the profile. */
export function currentWeightKg(
  profile: UserProfile | null,
  bodyWeights: BodyWeight[],
): number | null {
  const latest = [...bodyWeights].sort((a, b) => a.date.localeCompare(b.date)).at(-1)
  const weight = latest?.weight ?? profile?.body.weight
  return weight ? convertWeight(weight.value, weight.unit, 'kg') : null
}

const round = (value: number, step: number) => Math.round(value / step) * step

/**
 * A starting estimate: Mifflin-St Jeor for resting energy, an activity factor from the
 * training days, then a small surplus or deficit for the goal.
 */
export function suggestedTargets(
  profile: UserProfile,
  weightKg: number,
  year: number,
): Macros {
  const { heightCm, birthYear, sex } = profile.body
  const age = birthYear ? year - birthYear : 30
  const offset = sex === 'male' ? 5 : sex === 'female' ? -161 : -78
  const resting = heightCm
    ? 10 * weightKg + 6.25 * heightCm - 5 * age + offset
    : 22 * weightKg
  const days = profile.schedule.daysPerWeek
  const activity = days <= 2 ? 1.375 : days <= 4 ? 1.45 : 1.55
  const adjust = {
    build_muscle: 150,
    strength: 150,
    recomposition: -200,
    lose_fat: -400,
    general_fitness: 0,
  }[profile.goal]
  const floor = sex === 'male' ? 1500 : sex === 'female' ? 1200 : 1400
  const calories = round(Math.max(floor, resting * activity + adjust), 50)

  const leaner = profile.goal === 'lose_fat' || profile.goal === 'recomposition'
  const protein = round(weightKg * (leaner ? 1.8 : 1.6), 5)
  const fat = round((calories * 0.27) / 9, 5)
  const carbs = Math.max(0, round((calories - protein * 4 - fat * 9) / 4, 5))
  return { calories, protein, carbs, fat }
}

const shares: Record<MealSlot, number> = {
  breakfast: 0.25,
  lunch: 0.3,
  snack: 0.15,
  dinner: 0.3,
}
const slots = keysOf(mealSlotLabels)

/** Portions that give a meal its share of the day, in quarter servings. */
export function fitServings(
  meal: Meal,
  foods: Foods,
  slot: MealSlot,
  targets: Macros,
): number {
  const servings = (targets.calories * shares[slot]) / mealMacros(meal, foods).calories
  return Math.min(2, Math.max(0.5, round(servings, 0.25)))
}

const density = (meal: Meal, foods: Foods) => {
  const { protein, calories } = mealMacros(meal, foods)
  return protein / calories
}

interface PlanInputs {
  meals: Meal[]
  foods: Foods
  targets: Macros
  diet: Diet
}

/**
 * Rotates through the meals so days differ, then swaps in higher-protein meals on days
 * that would fall short. `seed` gives a different week each time.
 */
export function generateMealPlan({
  weekStart,
  seed,
  now,
  previous,
  ...inputs
}: PlanInputs & {
  weekStart: string
  seed: number
  now: string
  previous?: MealPlan
}): MealPlan {
  const { meals, foods, targets, diet } = inputs
  const options = Object.fromEntries(
    slots.map((slot) => [
      slot,
      meals.filter((m) => m.slots.includes(slot) && isAllowed(m, foods, diet)),
    ]),
  ) as Record<MealSlot, Meal[]>
  let yesterday: Partial<Record<MealSlot, Meal>> = {}

  const days = Array.from({ length: 7 }, (_, day) => {
    const today: Partial<Record<MealSlot, Meal>> = {}
    const used = () => Object.values(today)
    slots.forEach((slot, index) => {
      const list = options[slot]
      const rotated = list.map((_, k) => list[(seed + day + index * 3 + k) % list.length])
      today[slot] =
        rotated.find((m) => !used().includes(m) && m !== yesterday[slot]) ?? rotated[0]
    })

    const planned = (): PlannedMeal[] =>
      slots.flatMap((slot) => {
        const meal = today[slot]
        return meal
          ? [{ slot, mealId: meal.id, servings: fitServings(meal, foods, slot, targets) }]
          : []
      })

    for (let attempt = 0; attempt < 3; attempt++) {
      const protein = planned().reduce((total, p) => {
        const meal = today[p.slot]!
        return total + mealMacros(meal, foods, p.servings).protein
      }, 0)
      if (protein >= targets.protein * 0.95) break
      // Upgrade whichever slot has the most to gain
      const upgrades = slots.flatMap((slot) => {
        const current = today[slot]
        if (!current) return []
        const better = options[slot]
          .filter((m) => !used().includes(m) && m !== yesterday[slot])
          .sort((a, b) => density(b, foods) - density(a, foods))[0]
        const gain = better
          ? (density(better, foods) - density(current, foods)) * shares[slot]
          : 0
        return gain > 0 ? [{ slot, better, gain }] : []
      })
      const best = upgrades.sort((a, b) => b.gain - a.gain)[0]
      if (!best) break
      today[best.slot] = best.better
    }

    yesterday = today
    return { date: addDays(weekStart, day), meals: planned() }
  })

  return {
    id: weekStart,
    days,
    checked: [],
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
  }
}

function editMeals(
  plan: MealPlan,
  now: string,
  edit: (meal: PlannedMeal, date: string) => PlannedMeal,
): MealPlan {
  return {
    ...plan,
    days: plan.days.map((day) => ({
      ...day,
      meals: day.meals.map((meal) => edit(meal, day.date)),
    })),
    updatedAt: now,
  }
}

export function swapMeal(
  plan: MealPlan,
  date: string,
  slot: MealSlot,
  meal: Meal,
  foods: Foods,
  targets: Macros,
  now: string,
): MealPlan {
  return editMeals(plan, now, (planned, day) =>
    day === date && planned.slot === slot
      ? { slot, mealId: meal.id, servings: fitServings(meal, foods, slot, targets) }
      : planned,
  )
}

export function setServings(
  plan: MealPlan,
  date: string,
  slot: MealSlot,
  servings: number,
  now: string,
): MealPlan {
  const clamped = Math.min(4, Math.max(0.25, round(servings, 0.25)))
  return editMeals(plan, now, (planned, day) =>
    day === date && planned.slot === slot ? { ...planned, servings: clamped } : planned,
  )
}

/** Resizes every portion to the current targets. */
export function refitPlan(
  plan: MealPlan,
  { meals, foods, targets }: PlanInputs,
  now: string,
): MealPlan {
  const byId = new Map(meals.map((m) => [m.id, m]))
  return editMeals(plan, now, (planned) => {
    const meal = byId.get(planned.mealId)
    return meal
      ? { ...planned, servings: fitServings(meal, foods, planned.slot, targets) }
      : planned
  })
}

/** Meals in the plan that the current diet rules out. */
export function disallowedMeals(plan: MealPlan, { meals, foods, diet }: PlanInputs) {
  const byId = new Map(meals.map((m) => [m.id, m]))
  return plan.days.flatMap((day) =>
    day.meals.filter((planned) => {
      const meal = byId.get(planned.mealId)
      return meal && !isAllowed(meal, foods, diet)
    }),
  )
}

/** Replaces ruled-out meals with the next allowed one for the same slot. */
export function replaceDisallowed(
  plan: MealPlan,
  inputs: PlanInputs,
  now: string,
): MealPlan {
  const { meals, foods, targets, diet } = inputs
  const byId = new Map(meals.map((m) => [m.id, m]))
  let next = 0
  return editMeals(plan, now, (planned) => {
    const meal = byId.get(planned.mealId)
    if (!meal || isAllowed(meal, foods, diet)) return planned
    const options = meals.filter(
      (m) => m.slots.includes(planned.slot) && isAllowed(m, foods, diet),
    )
    const pick = options[next++ % options.length]
    return pick
      ? {
          slot: planned.slot,
          mealId: pick.id,
          servings: fitServings(pick, foods, planned.slot, targets),
        }
      : planned
  })
}

export interface GroceryItem {
  id: string
  name: string
  amount: number
  per: Food['per']
}

/** Rounded up, so you don't come home short. */
function shoppingAmount(amount: number, per: Food['per']): number {
  if (per === 'piece') return Math.ceil(amount)
  const step = amount > 500 ? 50 : 10
  return Math.ceil(amount / step - 1e-9) * step
}

/** Everything for the week, added up and grouped by aisle. */
export function groceryList(plan: MealPlan, meals: Meal[], foods: Foods) {
  const byId = new Map(meals.map((m) => [m.id, m]))
  const totals = new Map<string, number>()
  const seasoning = new Set<string>()
  for (const planned of plan.days.flatMap((day) => day.meals)) {
    const meal = byId.get(planned.mealId)
    if (!meal) continue
    for (const [id, amount] of Object.entries(meal.ingredients)) {
      totals.set(id, (totals.get(id) ?? 0) + amount * planned.servings)
    }
    meal.seasoning.forEach((s) => seasoning.add(s))
  }
  const groups = keysOf(aisleLabels).map((aisle) => ({
    aisle,
    items: [...totals]
      .filter(([id]) => foods[id]?.aisle === aisle)
      .map(([id, amount]): GroceryItem => {
        const { name, per } = foods[id]
        return { id, name, per, amount: shoppingAmount(amount, per) }
      })
      .sort((a, b) => a.name.localeCompare(b.name)),
  }))
  return { groups, seasoning: [...seasoning].sort() }
}

export function formatAmount(amount: number, per: Food['per']): string {
  if (per === 'piece') return String(Math.round(amount * 4) / 4)
  if (amount >= 1000) {
    return `${Math.round(amount / 10) / 100} ${per === 'g' ? 'kg' : 'L'}`
  }
  return `${Math.round(amount)} ${per}`
}
