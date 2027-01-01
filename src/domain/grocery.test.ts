import { describe, expect, it } from 'vitest'
import { foods } from '../data/foods.ts'
import { meals } from '../data/meals.ts'
import { storePreset } from '../data/storePresets.ts'
import { formFromProfile, profileFromForm } from '../features/profile/profileForm.ts'
import { NOW, sampleProfile } from '../testing/fixtures.ts'
import {
  ANY_STORE,
  formatCups,
  groceryList,
  groupByStore,
  storeFor,
  untickIncreased,
} from './grocery.ts'
import { batchPrep, swapSuggestions } from './mealPrep.ts'
import type { MealPlan, MealSlot } from './schemas/nutrition.ts'
import { userProfileSchema, type Shopping } from './schemas/profile.ts'

const week = (...days: [MealSlot, string, number][][]): MealPlan => ({
  id: '2027-01-04',
  days: Array.from({ length: 7 }, (_, i) => ({
    date: `2027-01-${String(4 + i).padStart(2, '0')}`,
    meals: (days[i] ?? []).map(([slot, mealId, servings]) => ({
      slot,
      mealId,
      servings,
    })),
  })),
  checked: [],
  createdAt: NOW,
  updatedAt: NOW,
})

const plan = week(
  [
    ['breakfast', 'moong-chilla', 1],
    ['dinner', 'kadai-paneer', 1],
  ],
  [
    ['breakfast', 'moong-chilla', 1.5],
    ['lunch', 'rajma-chawal', 1],
  ],
  [['dinner', 'paneer-bhurji-roti', 2]],
)

const preset: Shopping = { stores: storePreset, itemStores: {} }

describe('grocery list', () => {
  const { buy, pantry } = groceryList(plan, meals, foods)
  const item = (id: string) => buy.find((i) => i.id === id)

  it('adds exact amounts across meals and measures dry goods in cups', () => {
    // 120 g in one meal plus two 100 g portions
    expect(item('paneer')?.amount).toBe(320)
    // 70 g × 2.5 portions = 175 g, a little under one cup
    expect(item('moongDal')).toMatchObject({ amount: 175, cups: 1 })
    expect(formatCups(1.25)).toBe('1¼ cups')
    expect(formatCups(0.5)).toBe('½ cup')
  })

  it('keeps oil and spices out of the shopping list', () => {
    expect(item('oil')).toBeUndefined()
    expect(pantry.map((p) => p.name)).toEqual(
      expect.arrayContaining(['Cooking oil', 'Garam masala', 'Turmeric']),
    )
    expect(pantry.find((p) => p.id === 'oil')?.amount).toBeGreaterThan(0)
    expect(new Set(pantry.map((p) => p.id)).size).toBe(pantry.length)
  })

  it('unticks items the week now needs more of', () => {
    const ticked = { ...plan, checked: ['paneer', 'rajma', 'pantry-turmeric'] }
    const more = week([['dinner', 'paneer-bhurji-roti', 4]])
    const next = untickIncreased(ticked, { ...more, checked: ticked.checked }, meals)
    expect(next.checked).toEqual(['rajma', 'pantry-turmeric'])
  })
})

describe('stores', () => {
  it('sends each food to the store that suits it', () => {
    const store = (id: string) => storeFor(id, foods[id], preset).name
    expect(['paneer', 'moongDal', 'soyaChunks', 'atta'].map(store)).toEqual(
      Array(4).fill('Indian Grocery'),
    )
    expect(['greekYogurt', 'tofu', 'oats', 'mixedVeg', 'almonds'].map(store)).toEqual(
      Array(5).fill('Trader Joe’s'),
    )
    expect(['onion', 'milk', 'banana'].map(store)).toEqual(Array(3).fill('Safeway'))
  })

  it('falls back when a kind of store is missing, and honours moved items', () => {
    const onlySupermarket: Shopping = {
      stores: [{ id: 's', name: 'Local Mart', kind: 'supermarket' }],
      itemStores: {},
    }
    expect(storeFor('paneer', foods.paneer, onlySupermarket).name).toBe('Local Mart')
    expect(storeFor('paneer', foods.paneer, undefined)).toBe(ANY_STORE)
    const moved = { ...preset, itemStores: { paneer: 'supermarket' } }
    expect(storeFor('paneer', foods.paneer, moved).name).toBe('Safeway')
  })

  it('groups the list in the order of your stores', () => {
    const { buy } = groceryList(plan, meals, foods)
    const groups = groupByStore(buy, foods, preset)
    expect(groups.map((g) => g.store.name)).toEqual([
      'Indian Grocery',
      'Trader Joe’s',
      'Safeway',
    ])
    expect(groups.flatMap((g) => g.items)).toHaveLength(buy.length)
    expect(groupByStore(buy, foods, undefined).map((g) => g.store.id)).toEqual(['any'])
  })

  it('keeps stores when the profile form is saved', () => {
    const profile = userProfileSchema.parse({ ...sampleProfile, shopping: preset })
    const result = profileFromForm(formFromProfile(profile), profile, NOW)
    expect(result.ok && result.profile.shopping).toEqual(preset)
  })
})

describe('meal prep', () => {
  const targets = { calories: 2300, protein: 115, carbs: 300, fat: 70 }

  it('suggests close swaps and says why', () => {
    const options = swapSuggestions({
      current: { slot: 'lunch', mealId: 'rajma-chawal', servings: 1 },
      meals,
      foods,
      diet: { eggs: false, dairy: true },
      targets,
      exclude: ['rajma-chawal'],
    })
    expect(options).toHaveLength(3)
    for (const option of options) {
      expect(option.meal.slots).toContain('lunch')
      expect(option.meal.ingredients.egg).toBeUndefined()
      expect(option.reason).toMatch(/protein · /)
    }
  })

  it('preps only what Monday to Wednesday need', () => {
    const steps = batchPrep(plan, meals, foods)
    // Monday's chilla batter is soaked, but not pressure cooked with the beans
    expect(steps[0]).toContain('70 g rajma')
    expect(steps[0]).toContain('70 g moong dal for Monday’s chilla')
    expect(steps[1]).toContain('70 g rajma')
    expect(steps[1]).not.toContain('moong')
    expect(batchPrep(week(), meals, foods)).toEqual([])
  })
})
