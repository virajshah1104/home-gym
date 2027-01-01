import { describe, expect, it } from 'vitest'
import { foods } from '../data/foods.ts'
import { meals } from '../data/meals.ts'
import { NOW, sampleProfile } from '../testing/fixtures.ts'
import {
  dietFor,
  generateMealPlan,
  groceryList,
  isAllowed,
  mealMacros,
  suggestedTargets,
  sumMacros,
  swapMeal,
  type Diet,
} from './nutrition.ts'
import type { MealPlan } from './schemas/nutrition.ts'
import type { UserProfile } from './schemas/profile.ts'

const profile = (changes: Partial<UserProfile>): UserProfile => ({
  ...sampleProfile,
  body: { heightCm: 175, birthYear: 1997, sex: 'male' },
  goal: 'build_muscle',
  ...changes,
})

const vegetarian: Diet = { eggs: false, dairy: true }
const targets = { calories: 2300, protein: 115, carbs: 300, fat: 70 }
const byId = new Map(meals.map((m) => [m.id, m]))

const plan = (diet = vegetarian, seed = 1) =>
  generateMealPlan({
    meals,
    foods,
    targets,
    diet,
    weekStart: '2027-01-04',
    seed,
    now: NOW,
  })

const dayMacros = (week: MealPlan) =>
  week.days.map((day) =>
    sumMacros(day.meals.map((m) => mealMacros(byId.get(m.mealId)!, foods, m.servings))),
  )

describe('targets', () => {
  it('uses Mifflin-St Jeor with a small surplus to build muscle', () => {
    // Resting 1649 kcal, × 1.45 for three days a week, + 150
    expect(suggestedTargets(profile({}), 70, 2027)).toEqual({
      calories: 2550,
      protein: 110,
      carbs: 360,
      fat: 75,
    })
  })

  it('runs a deficit with more protein to lose fat', () => {
    const lean = suggestedTargets(profile({ goal: 'lose_fat' }), 70, 2027)
    expect(lean.calories).toBeLessThan(2100)
    expect(lean.protein).toBe(125)
  })
})

describe('meal plan', () => {
  it('uses only meals, and foods, that the data knows', () => {
    for (const meal of meals) {
      for (const id of Object.keys(meal.ingredients)) expect(foods[id]).toBeDefined()
    }
  })

  it('leaves out eggs unless they are included, and dairy for vegans', () => {
    expect(
      dietFor(profile({ diet: { pattern: 'vegetarian', cuisine: 'indian' } })),
    ).toEqual(vegetarian)
    for (const diet of [vegetarian, { eggs: false, dairy: false }]) {
      for (let seed = 0; seed < 20; seed++) {
        const used = plan(diet, seed).days.flatMap((d) => d.meals)
        expect(used).toHaveLength(28)
        expect(used.every((m) => isAllowed(byId.get(m.mealId)!, foods, diet))).toBe(true)
      }
    }
  })

  it('stays close to the targets across seven varied days', () => {
    for (let seed = 0; seed < 20; seed++) {
      const week = plan(vegetarian, seed)
      expect(week.days.map((d) => d.date)).toContain('2027-01-10')
      for (const day of dayMacros(week)) {
        expect(Math.abs(day.calories - targets.calories)).toBeLessThan(230)
        expect(day.protein).toBeGreaterThan(targets.protein * 0.85)
      }
      const lunches = week.days.map((d) => d.meals[1].mealId)
      expect(new Set(lunches).size).toBeGreaterThanOrEqual(3)
    }
  })

  it('swaps one meal and sizes it for its slot', () => {
    const week = plan()
    const next = swapMeal(
      week,
      '2027-01-05',
      'lunch',
      byId.get('soya-curry-roti')!,
      foods,
      targets,
      NOW,
    )
    expect(next.days[1].meals[1]).toMatchObject({
      mealId: 'soya-curry-roti',
      servings: 1.5,
    })
    expect(next.days[0]).toEqual(week.days[0])
    expect(next.days[1].meals[0]).toEqual(week.days[1].meals[0])
  })
})

describe('grocery list', () => {
  it('adds up ingredients across the week and groups them', () => {
    const day = (date: string, mealId: string, servings: number) => ({
      date,
      meals: [{ slot: 'lunch' as const, mealId, servings }],
    })
    const week: MealPlan = {
      ...plan(),
      days: [
        day('2027-01-04', 'greek-banana', 1),
        day('2027-01-05', 'greek-banana', 1.25),
        day('2027-01-06', 'palak-paneer', 1),
      ],
    }
    const { groups, seasoning } = groceryList(week, meals, foods)
    const items = Object.fromEntries(
      groups.flatMap((g) => g.items.map((i) => [i.id, [g.aisle, i.amount]])),
    )
    expect(items.greekYogurt).toEqual(['protein', 450])
    // 2.25 bananas rounds up to 3
    expect(items.banana).toEqual(['produce', 3])
    expect(items.atta).toEqual(['pantry', 60])
    expect(seasoning).toContain('Garam masala')
  })
})
