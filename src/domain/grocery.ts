import { slugify } from './ids.ts'
import type { Food, Foods, Meal } from './nutrition.ts'
import type { MealPlan } from './schemas/nutrition.ts'
import type { Shopping, Store, StoreKind } from './schemas/profile.ts'

/** Used when no store of a fitting kind is set up. */
export const ANY_STORE: Store = { id: 'any', name: 'Any store', kind: 'other' }

/** Where to look next when you have no store of a food's own kind. */
const fallbacks: Record<StoreKind, StoreKind[]> = {
  indian: ['indian', 'supermarket', 'specialty', 'other'],
  specialty: ['specialty', 'supermarket', 'other'],
  supermarket: ['supermarket', 'specialty', 'other'],
  other: ['other', 'supermarket'],
}

/** The store you moved an item to, otherwise the best fit among your stores. */
export function storeFor(
  foodId: string,
  food: Pick<Food, 'store'>,
  shopping: Shopping | undefined,
): Store {
  const stores = shopping?.stores ?? []
  const moved = shopping?.itemStores[foodId]
  if (moved === ANY_STORE.id) return ANY_STORE
  const chosen = stores.find((store) => store.id === moved)
  if (chosen) return chosen
  for (const kind of fallbacks[food.store]) {
    const match = stores.find((store) => store.kind === kind)
    if (match) return match
  }
  return ANY_STORE
}

export interface GroceryItem {
  id: string
  name: string
  amount: number
  per: Food['per']
  aisle: Food['aisle']
  /** Dry grains and dals, which are easier to measure in cups. */
  cups?: number
}

export interface PantryItem {
  id: string
  name: string
  /** Only for staples with a measured amount, such as oil. */
  amount?: number
  per?: Food['per']
}

/** The total of each food across the week, for the portions planned. */
export function foodTotals(plan: MealPlan, meals: Meal[]): Map<string, number> {
  const byId = new Map(meals.map((meal) => [meal.id, meal]))
  const totals = new Map<string, number>()
  for (const planned of plan.days.flatMap((day) => day.meals)) {
    for (const [id, amount] of Object.entries(
      byId.get(planned.mealId)?.ingredients ?? {},
    )) {
      totals.set(id, (totals.get(id) ?? 0) + amount * planned.servings)
    }
  }
  return totals
}

/** Rounded up only a little, so you buy what you need without coming up short. */
function shoppingAmount(amount: number, per: Food['per']): number {
  const step = per === 'piece' ? 1 : 5
  return Math.ceil(amount / step - 1e-9) * step
}

/** Everything for the week: what to buy, and what to check you already have. */
export function groceryList(plan: MealPlan, meals: Meal[], foods: Foods) {
  const byId = new Map(meals.map((meal) => [meal.id, meal]))
  const seasoning = new Set(
    plan.days.flatMap((day) =>
      day.meals.flatMap((planned) => byId.get(planned.mealId)?.seasoning ?? []),
    ),
  )
  const buy: GroceryItem[] = []
  const pantry: PantryItem[] = []

  for (const [id, total] of foodTotals(plan, meals)) {
    const food = foods[id]
    if (!food) continue
    const { name, per, aisle, cup } = food
    const amount = shoppingAmount(total, per)
    if (food.staple) pantry.push({ id, name, amount, per })
    else {
      const cups = cup ? Math.ceil((amount / cup) * 4 - 1e-9) / 4 : undefined
      buy.push({ id, name, per, aisle, amount, ...(cups ? { cups } : {}) })
    }
  }
  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name)
  return {
    buy: buy.sort(byName),
    pantry: [
      ...pantry.sort(byName),
      ...[...seasoning]
        .sort()
        .map((name): PantryItem => ({ id: `pantry-${slugify(name)}`, name })),
    ],
  }
}

/** Items grouped by where to buy them, in the order of your stores. */
export function groupByStore(
  items: GroceryItem[],
  foods: Foods,
  shopping: Shopping | undefined,
): { store: Store; items: GroceryItem[] }[] {
  const grouped = new Map<string, { store: Store; items: GroceryItem[] }>()
  for (const store of [...(shopping?.stores ?? []), ANY_STORE]) {
    grouped.set(store.id, { store, items: [] })
  }
  for (const item of items) {
    grouped.get(storeFor(item.id, foods[item.id], shopping).id)!.items.push(item)
  }
  return [...grouped.values()].filter((group) => group.items.length > 0)
}

/** Unticks anything the week now needs more of, so it doesn't get missed. */
export function untickIncreased(
  before: MealPlan,
  after: MealPlan,
  meals: Meal[],
): MealPlan {
  const old = foodTotals(before, meals)
  const now = foodTotals(after, meals)
  return {
    ...after,
    checked: after.checked.filter(
      (id) => (now.get(id) ?? 0) <= (old.get(id) ?? 0) + 0.01,
    ),
  }
}

export function formatAmount(amount: number, per: Food['per']): string {
  if (per === 'piece') return String(Math.round(amount * 4) / 4)
  if (amount >= 1000) {
    return `${Math.round(amount / 10) / 100} ${per === 'g' ? 'kg' : 'L'}`
  }
  return `${Math.round(amount)} ${per}`
}

export function formatCups(cups: number): string {
  const whole = Math.floor(cups)
  const quarter = { 0: '', 0.25: '¼', 0.5: '½', 0.75: '¾' }[cups - whole] ?? ''
  return `${whole || ''}${quarter} ${cups > 1 ? 'cups' : 'cup'}`
}
