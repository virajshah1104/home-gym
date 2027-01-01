import { useState } from 'react'
import { Link } from 'react-router'
import { foods } from '../../data/foods.ts'
import { meals } from '../../data/meals.ts'
import { addDays, formatDate } from '../../domain/dates.ts'
import { untickIncreased } from '../../domain/grocery.ts'
import { nowIso } from '../../domain/ids.ts'
import { batchPrep } from '../../domain/mealPrep.ts'
import {
  disallowedMeals,
  generateMealPlan,
  mealMacros,
  refitPlan,
  replaceDisallowed,
  setServings,
  sumMacros,
  swapMeal,
} from '../../domain/nutrition.ts'
import {
  mealSlotLabels,
  type Macros,
  type MealPlan,
  type PlannedMeal,
} from '../../domain/schemas/nutrition.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Ring } from '../../ui/Ring.tsx'
import { buttonClass } from '../../ui/styles.ts'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'
import { DayStrip } from './DayStrip.tsx'
import { MealCard } from './MealCard.tsx'
import { RecipeSheet } from './RecipeSheet.tsx'
import { SwapSheet } from './SwapSheet.tsx'
import { useNutrition } from './useNutrition.ts'

const randomSeed = () => Math.floor(Math.random() * 997)

export function MealsTab({ weekStart, today }: { weekStart: string; today: string }) {
  const { store, data } = useAppData()
  const { targets, diet, mealById, inputs } = useNutrition()
  const toast = useToast()
  const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  // Until a day is picked, follow today
  const [picked, setDate] = useState<string>()
  const date = picked ?? (dates.includes(today) ? today : weekStart)
  const [swapping, setSwapping] = useState<PlannedMeal>()
  const [recipeSlot, setRecipeSlot] = useState<PlannedMeal['slot']>()
  const [error, setError] = useState<string>()
  const plan = data.mealPlans.find((p) => p.id === weekStart)
  const range = `${formatDate(weekStart)} – ${formatDate(dates[6])}`

  const fail = (reason: unknown) =>
    setError(reason instanceof Error ? reason.message : String(reason))

  const save = async (next: MealPlan, message: string) => {
    try {
      // Anything now needed in a larger amount goes back on the shopping list
      await store.mealPlans.save(plan ? untickIncreased(plan, next, meals) : next)
      setError(undefined)
      toast(message)
    } catch (reason) {
      fail(reason)
    }
  }

  if (!targets) {
    return (
      <Card title="Add your body weight first">
        <p className="mb-3">
          Calorie and protein targets come from your weight, height and goal.
        </p>
        <Link
          to="/settings/profile"
          state={{ from: '/food' }}
          className={buttonClass.primary}
        >
          Open profile
        </Link>
      </Card>
    )
  }

  const create = () =>
    void store.mealPlans
      .save(
        generateMealPlan({
          ...inputs,
          targets,
          weekStart,
          seed: randomSeed(),
          now: nowIso(),
          previous: plan,
        }),
      )
      .then(() => toast('Meal plan ready'), fail)

  if (!plan) {
    return (
      <Card title={`Plan ${range}`}>
        <p className="mb-3">
          Seven days of vegetarian Indian meals{diet.eggs ? ', with eggs,' : ''} sized to
          about {targets.calories} kcal and {targets.protein} g protein. Swap anything you
          don’t fancy.
        </p>
        <Button variant="primary" className="min-h-14 w-full text-lg" onClick={create}>
          Create meal plan
        </Button>
        {error && (
          <p role="alert" className="text-danger pt-2">
            {error}
          </p>
        )}
      </Card>
    )
  }

  const macrosOf = (planned: PlannedMeal): Macros | undefined => {
    const meal = mealById.get(planned.mealId)
    return meal && mealMacros(meal, foods, planned.servings)
  }
  const progress = plan.days.map((day) => {
    const logs = data.foodLogs.filter((log) => log.date === day.date)
    const logFor = (slot: PlannedMeal['slot']) => logs.find((log) => log.slot === slot)
    return {
      date: day.date,
      logs,
      logFor,
      meals: day.meals.length,
      eaten: day.meals.filter((m) => logFor(m.slot)).length,
      planned: sumMacros(
        day.meals.flatMap((m) => logFor(m.slot)?.macros ?? macrosOf(m) ?? []),
      ),
      eatenMacros: sumMacros(logs.map((log) => log.macros)),
    }
  })
  const day = plan.days.find((d) => d.date === date) ?? plan.days[0]
  const { logFor, planned, eatenMacros } = progress.find((p) => p.date === day.date)!
  const ruledOut = disallowedMeals(plan, { ...inputs, targets })
  const offTarget = Math.abs(planned.calories - targets.calories) > targets.calories * 0.1
  // Prep happens before the week starts, so it isn't shown part way through
  const prep = today <= weekStart ? batchPrep(plan, meals, foods) : []

  const toggleEaten = async (entry: PlannedMeal) => {
    const log = logFor(entry.slot)
    const meal = mealById.get(entry.mealId)
    try {
      if (log) {
        await store.foodLogs.remove(log.id)
        toast('Removed from your log')
        return
      }
      if (!meal) return
      const now = nowIso()
      await store.foodLogs.save({
        id: `${day.date}:${entry.slot}`,
        date: day.date,
        slot: entry.slot,
        mealId: meal.id,
        name: meal.name,
        servings: entry.servings,
        macros: mealMacros(meal, foods, entry.servings),
        createdAt: now,
        updatedAt: now,
      })
      toast(`${mealSlotLabels[entry.slot]} logged. Nice work!`)
    } catch (reason) {
      fail(reason)
    }
  }

  const recipe = day.meals.find((m) => m.slot === recipeSlot)
  const recipeLog = recipe && logFor(recipe.slot)

  return (
    <>
      <DayStrip
        days={progress.map((p) => ({
          date: p.date,
          meals: p.meals,
          eaten: p.eaten,
          plannedProtein: p.planned.protein,
          eatenProtein: p.eatenMacros.protein,
        }))}
        selected={day.date}
        today={today}
        proteinTarget={targets.protein}
        onSelect={setDate}
      />

      {ruledOut.length > 0 && (
        <Card title="Your diet changed">
          <p className="mb-3">
            {ruledOut.length} planned {ruledOut.length === 1 ? 'meal uses' : 'meals use'}{' '}
            food you now leave out.
          </p>
          <Button
            onClick={() =>
              void save(
                replaceDisallowed(plan, { ...inputs, targets }, nowIso()),
                'Meals replaced',
              )
            }
          >
            Replace them
          </Button>
        </Card>
      )}

      {prep.length > 0 && (
        <details className="bg-surface rounded-2xl px-5 py-2">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-semibold">
            Weekend prep
            <span className="text-muted text-sm font-normal">Optional</span>
          </summary>
          <ol className="text-muted list-decimal space-y-2 pt-1 pb-2 pl-5">
            {prep.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </details>
      )}

      <section aria-label="Day summary" className="bg-surface rounded-3xl p-4">
        <h2 className="text-lg font-semibold">
          {formatDate(day.date, { weekday: 'long', month: 'short', day: 'numeric' })}
        </h2>
        <div className="mt-2 flex justify-around gap-3">
          <Goal
            label="kcal"
            eaten={eatenMacros.calories}
            planned={planned.calories}
            target={targets.calories}
          />
          <Goal
            label="g protein"
            eaten={eatenMacros.protein}
            planned={planned.protein}
            target={targets.protein}
          />
        </div>
        <p className="text-muted mt-2 text-center text-sm tabular-nums">
          Planned {planned.calories} kcal · {planned.protein} g protein · carbs{' '}
          {planned.carbs} g · fat {planned.fat} g
        </p>
        {offTarget && (
          <Button
            className="mt-3 w-full"
            onClick={() =>
              void save(
                refitPlan(plan, { ...inputs, targets }, nowIso()),
                'Portions updated',
              )
            }
          >
            Fit this week’s portions to target
          </Button>
        )}
      </section>

      {day.meals.map((entry) => {
        const log = logFor(entry.slot)
        return (
          <MealCard
            key={entry.slot}
            entry={entry}
            meal={mealById.get(entry.mealId)}
            log={log}
            macros={log?.macros ?? macrosOf(entry)}
            canEat={day.date <= today}
            onRecipe={() => setRecipeSlot(entry.slot)}
            onSwap={() => setSwapping(entry)}
            onEaten={() => void toggleEaten(entry)}
          />
        )
      })}
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <Button
        onClick={() => {
          if (window.confirm(`Replace all meals for ${range} with new ones?`)) create()
        }}
      >
        New meals for this week
      </Button>
      <p className="text-muted text-sm">
        Totals are estimates from typical food values. Grains, dals and beans are weighed
        dry.
      </p>

      <RecipeSheet
        meal={recipe && mealById.get(recipeLog?.mealId ?? recipe.mealId)}
        servings={recipeLog?.servings ?? recipe?.servings ?? 1}
        locked={Boolean(recipeLog)}
        onServings={(servings) =>
          recipe &&
          void save(
            setServings(plan, day.date, recipe.slot, servings, nowIso()),
            'Portion updated',
          )
        }
        onClose={() => setRecipeSlot(undefined)}
      />
      <SwapSheet
        entry={swapping}
        exclude={day.meals.map((m) => m.mealId)}
        diet={diet}
        targets={targets}
        onClose={() => setSwapping(undefined)}
        onPick={(option) => {
          const entry = swapping!
          setSwapping(undefined)
          void save(
            swapMeal(plan, day.date, entry.slot, option, foods, targets, nowIso()),
            `Swapped to ${option.name}`,
          )
        }}
      />
    </>
  )
}

/** Eaten so far, against the target, with the plan drawn faintly behind. */
function Goal({
  label,
  eaten,
  planned,
  target,
}: {
  label: string
  eaten: number
  planned: number
  target: number
}) {
  return (
    <div className="flex flex-col items-center">
      <Ring
        fraction={eaten / target}
        ghost={planned / target}
        width={3.5}
        className="size-24"
      >
        <span className="text-2xl font-extrabold tabular-nums">{eaten}</span>
        <span className="text-muted text-xs">of {target}</span>
      </Ring>
      <p className="mt-1 text-sm font-semibold">{label} eaten</p>
    </div>
  )
}
