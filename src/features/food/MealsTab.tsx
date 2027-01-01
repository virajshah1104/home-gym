import { useState } from 'react'
import { Link } from 'react-router'
import { foods } from '../../data/foods.ts'
import { meals } from '../../data/meals.ts'
import { addDays, formatDate, parseDate } from '../../domain/dates.ts'
import { nowIso } from '../../domain/ids.ts'
import {
  disallowedMeals,
  fitServings,
  formatAmount,
  generateMealPlan,
  isAllowed,
  mealMacros,
  refitPlan,
  replaceDisallowed,
  setServings,
  sumMacros,
  swapMeal,
  type Meal,
} from '../../domain/nutrition.ts'
import {
  mealSlotLabels,
  type FoodLog,
  type Macros,
  type MealPlan,
  type PlannedMeal,
} from '../../domain/schemas/nutrition.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Chips } from '../../ui/Chips.tsx'
import { Icon } from '../../ui/Icon.tsx'
import { Sheet } from '../../ui/Sheet.tsx'
import { buttonClass } from '../../ui/styles.ts'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'
import { MacroBars, macroLine } from './MacroBars.tsx'
import { useNutrition } from './useNutrition.ts'

const randomSeed = () => Math.floor(Math.random() * 997)

export function MealsTab({ weekStart, today }: { weekStart: string; today: string }) {
  const { store, data } = useAppData()
  const { targets, diet, mealById, inputs } = useNutrition()
  const toast = useToast()
  const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const [date, setDate] = useState(dates.includes(today) ? today : weekStart)
  const [swapping, setSwapping] = useState<PlannedMeal>()
  const [error, setError] = useState<string>()
  const plan = data.mealPlans.find((p) => p.id === weekStart)
  const range = `${formatDate(weekStart)} – ${formatDate(dates[6])}`

  const save = async (next: MealPlan, message: string) => {
    try {
      await store.mealPlans.save(next)
      setError(undefined)
      toast(message)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  if (!targets) {
    return (
      <Card title="Add your body weight first">
        <p className="mb-3">
          Calorie and protein targets come from your weight, height and goal.
        </p>
        <Link to="/settings/profile" className={buttonClass.primary}>
          Open profile
        </Link>
      </Card>
    )
  }

  const create = () =>
    void save(
      generateMealPlan({
        ...inputs,
        targets,
        weekStart,
        seed: randomSeed(),
        now: nowIso(),
        previous: plan,
      }),
      'Meal plan ready',
    )

  if (!plan) {
    return (
      <Card title={`Plan ${range}`}>
        <p className="mb-3">
          Seven days of vegetarian Indian meals{diet.eggs ? ', with eggs,' : ''} sized to
          about {targets.calories} kcal and {targets.protein} g protein. Swap any meal
          afterwards.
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

  const day = plan.days.find((d) => d.date === date) ?? plan.days[0]
  const logs = data.foodLogs.filter((log) => log.date === day.date)
  const logFor = (slot: PlannedMeal['slot']) => logs.find((log) => log.slot === slot)
  const macrosOf = (planned: PlannedMeal): Macros | null => {
    const meal = mealById.get(planned.mealId)
    return meal ? mealMacros(meal, foods, planned.servings) : null
  }
  const planned = sumMacros(
    day.meals.flatMap((m) => logFor(m.slot)?.macros ?? macrosOf(m) ?? []),
  )
  const eaten = sumMacros(logs.map((log) => log.macros))
  const ruledOut = disallowedMeals(plan, { ...inputs, targets })
  const offTarget = Math.abs(planned.calories - targets.calories) > targets.calories * 0.1

  const toggleEaten = async (entry: PlannedMeal, meal: Meal) => {
    const log = logFor(entry.slot)
    try {
      if (log) {
        await store.foodLogs.remove(log.id)
        toast('Marked as not eaten')
        return
      }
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
      toast(`${mealSlotLabels[entry.slot]} logged`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  return (
    <>
      <Chips
        segmented
        hideLabel
        label="Day"
        options={dates.map((value) => ({
          value,
          label: `${formatDate(value, { weekday: 'short' })}\n${parseDate(value).getDate()}`,
        }))}
        value={day.date}
        onChange={setDate}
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
      <Card
        title={formatDate(day.date, {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        })}
      >
        <MacroBars planned={planned} eaten={eaten} targets={targets} />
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
      </Card>

      {day.meals.map((entry) => (
        <MealCard
          key={entry.slot}
          entry={entry}
          meal={mealById.get(entry.mealId)}
          log={logFor(entry.slot)}
          canEat={day.date <= today}
          onSwap={() => setSwapping(entry)}
          onEaten={toggleEaten}
          onServings={(servings) =>
            void save(
              setServings(plan, day.date, entry.slot, servings, nowIso()),
              'Portion updated',
            )
          }
        />
      ))}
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

      <Sheet
        title={swapping ? `Swap ${mealSlotLabels[swapping.slot].toLowerCase()}` : ''}
        open={swapping !== undefined}
        onClose={() => setSwapping(undefined)}
      >
        {swapping && (
          <ul className="flex flex-col gap-2">
            {meals
              .filter(
                (m) =>
                  m.id !== swapping.mealId &&
                  m.slots.includes(swapping.slot) &&
                  isAllowed(m, foods, diet),
              )
              .map((option) => (
                <li key={option.id}>
                  <button
                    type="button"
                    className="border-line active:bg-line w-full rounded-2xl border px-4 py-2 text-left"
                    onClick={() => {
                      const entry = swapping
                      setSwapping(undefined)
                      void save(
                        swapMeal(
                          plan,
                          day.date,
                          entry.slot,
                          option,
                          foods,
                          targets,
                          nowIso(),
                        ),
                        `Swapped to ${option.name}`,
                      )
                    }}
                  >
                    <span className="block font-semibold">{option.name}</span>
                    <span className="text-muted block text-sm">
                      {macroLine(
                        mealMacros(
                          option,
                          foods,
                          fitServings(option, foods, swapping.slot, targets),
                        ),
                      )}
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        )}
      </Sheet>
    </>
  )
}

const portionButton =
  'bg-bg border-line size-11 rounded-xl border text-xl font-semibold active:bg-line disabled:opacity-30'

function MealCard({
  entry,
  meal,
  log,
  canEat,
  onSwap,
  onEaten,
  onServings,
}: {
  entry: PlannedMeal
  meal: Meal | undefined
  log: FoodLog | undefined
  canEat: boolean
  onSwap: () => void
  onEaten: (entry: PlannedMeal, meal: Meal) => Promise<void>
  onServings: (servings: number) => void
}) {
  // Once eaten, show what was logged, even if the plan has changed since
  const servings = log?.servings ?? entry.servings
  const name = log?.name ?? meal?.name ?? 'Removed meal'
  const macros = log?.macros ?? (meal && mealMacros(meal, foods, servings))

  return (
    <section
      className={`bg-surface rounded-2xl border p-4 ${log ? 'border-accent' : 'border-transparent'}`}
    >
      <p className="text-accent text-xs font-bold tracking-wider uppercase">
        {mealSlotLabels[entry.slot]}
      </p>
      <h2 className="text-lg font-semibold">{name}</h2>
      {macros && <p className="text-muted text-sm tabular-nums">{macroLine(macros)}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div role="group" aria-label={`Portion of ${name}`} className="flex items-center">
          <button
            type="button"
            aria-label="Smaller portion"
            className={portionButton}
            disabled={Boolean(log) || servings <= 0.25}
            onClick={() => onServings(servings - 0.25)}
          >
            −
          </button>
          <output className="w-12 text-center font-semibold tabular-nums">
            {servings}×
          </output>
          <button
            type="button"
            aria-label="Larger portion"
            className={portionButton}
            disabled={Boolean(log) || servings >= 4}
            onClick={() => onServings(servings + 0.25)}
          >
            +
          </button>
        </div>
        <Button className="ml-auto" disabled={Boolean(log)} onClick={onSwap}>
          <Icon name="swap" />
          Swap
        </Button>
      </div>
      {(canEat || log) && (
        <Button
          className="mt-2 min-h-12 w-full"
          variant={log ? 'secondary' : 'primary'}
          aria-pressed={Boolean(log)}
          disabled={!meal}
          onClick={() => meal && void onEaten(entry, meal)}
        >
          <Icon name="check" />
          {log ? 'Eaten' : 'Ate it'}
        </Button>
      )}

      {meal && (
        <details className="mt-2">
          <summary className="text-accent min-h-11 cursor-pointer py-2 text-sm font-semibold">
            Ingredients and how to
          </summary>
          <ul className="text-sm">
            {Object.entries(meal.ingredients).map(([id, amount]) => (
              <li key={id} className="flex justify-between gap-3">
                <span>{foods[id].name}</span>
                <span className="text-muted tabular-nums">
                  {formatAmount(amount * servings, foods[id].per)}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-muted pt-2 text-sm">{meal.prep}</p>
          {meal.seasoning.length > 0 && (
            <p className="text-muted text-sm">Season with {meal.seasoning.join(', ')}.</p>
          )}
        </details>
      )}
    </section>
  )
}
