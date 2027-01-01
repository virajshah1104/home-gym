import { formatAmount, foodTotals } from './grocery.ts'
import {
  fitServings,
  isAllowed,
  mealMacros,
  type Diet,
  type Foods,
  type Meal,
} from './nutrition.ts'
import type { Macros, MealPlan, MealSlot, PlannedMeal } from './schemas/nutrition.ts'

export interface SwapSuggestion {
  meal: Meal
  servings: number
  macros: Macros
  reason: string
}

function reasonFor(
  option: Meal,
  optionProtein: number,
  current: Meal,
  currentProtein: number,
): string {
  const difference = Math.round(optionProtein - currentProtein)
  const protein =
    Math.abs(difference) <= Math.max(5, currentProtein * 0.15)
      ? 'Similar protein'
      : difference > 0
        ? `${difference} g more protein`
        : `${-difference} g less protein`
  const time =
    option.minutes <= current.minutes - 5
      ? `faster, ${option.minutes} min`
      : current.ahead && !option.ahead
        ? 'no soaking'
        : `${option.minutes} min`
  return `${protein} · ${time}`
}

/** The closest alternatives by protein, then calories, with why each one fits. */
export function swapSuggestions({
  current,
  meals,
  foods,
  diet,
  targets,
  exclude = [],
  count = 3,
}: {
  current: PlannedMeal
  meals: Meal[]
  foods: Foods
  diet: Diet
  targets: Macros
  /** Meal IDs already on that day. */
  exclude?: string[]
  count?: number
}): SwapSuggestion[] {
  const now = meals.find((meal) => meal.id === current.mealId)
  const slot: MealSlot = current.slot
  const options = meals.filter(
    (meal) =>
      meal.id !== current.mealId &&
      meal.slots.includes(slot) &&
      !exclude.includes(meal.id) &&
      isAllowed(meal, foods, diet),
  )
  const sized = options.map((meal) => {
    const servings = fitServings(meal, foods, slot, targets)
    return { meal, servings, macros: mealMacros(meal, foods, servings) }
  })
  if (!now) return sized.slice(0, count).map((o) => ({ ...o, reason: 'Fits this slot' }))

  const before = mealMacros(now, foods, current.servings)
  const distance = ({ meal, macros }: (typeof sized)[number]) =>
    Math.abs(macros.protein - before.protein) / Math.max(1, before.protein) +
    Math.abs(macros.calories - before.calories) / Math.max(1, before.calories) / 2 +
    Math.max(0, meal.minutes - now.minutes) / 120
  return sized
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, count)
    .map((option) => ({
      ...option,
      reason: reasonFor(option.meal, option.macros.protein, now, before.protein),
    }))
}

/**
 * An optional weekend head start covering Monday to Wednesday, since cooked dal and
 * beans only keep a few days in the fridge.
 */
export function batchPrep(plan: MealPlan, meals: Meal[], foods: Foods): string[] {
  const early = { ...plan, days: plan.days.slice(0, 3) }
  const totals = foodTotals(early, meals)
  const amountOf = (id: string, total: number) => {
    const { name, per } = foods[id]
    const amount = formatAmount(Math.ceil(total / 5) * 5, per)
    return `${amount} ${name.replace(/ \(.*\)/, '').toLowerCase()}`
  }
  const list = (ids: string[]) => ids.map((id) => amountOf(id, totals.get(id)!))
  const have = [...totals.keys()].sort()
  const beans = have.filter((id) => foods[id].soak)
  const cook = have.filter((id) => foods[id].soak || foods[id].batchCook)
  const chop = have.filter((id) => ['onion', 'capsicum', 'tomato'].includes(id))

  // Only chillas start from soaked moong dal. Batter doesn't keep all week, so only
  // Monday's is soaked ahead.
  const monday = { ...plan, days: plan.days.slice(0, 1) }
  const chilla = monday.days[0].meals.some(({ mealId }) => {
    const meal = meals.find((m) => m.id === mealId)
    return Boolean(meal?.ahead && meal.ingredients.moongDal)
  })
  const soak = [
    ...list(beans),
    ...(chilla
      ? [
          `${amountOf('moongDal', foodTotals(monday, meals).get('moongDal')!)} for Monday’s chilla`,
        ]
      : []),
  ]

  const steps: string[] = []
  if (soak.length) steps.push(`Saturday night, soak ${soak.join(', ')}.`)
  if (cook.length) {
    steps.push(
      `Sunday, pressure cook ${list(cook).join(', ')} separately and refrigerate. Use within 3 days.`,
    )
  }
  if (chop.length) {
    steps.push(
      `Chop ${list(chop).join(', ')} and keep them in boxes for Monday to Wednesday.`,
    )
  }
  return steps
}
