import type { Meal } from '../../domain/nutrition.ts'
import {
  mealSlotLabels,
  type FoodLog,
  type Macros,
  type MealSlot,
  type PlannedMeal,
} from '../../domain/schemas/nutrition.ts'
import { Button } from '../../ui/Button.tsx'
import { Icon } from '../../ui/Icon.tsx'
import { Pill } from '../../ui/Pill.tsx'

const slotIcons: Record<MealSlot, 'sunrise' | 'sun' | 'bolt' | 'moon'> = {
  breakfast: 'sunrise',
  lunch: 'sun',
  snack: 'bolt',
  dinner: 'moon',
}

export function MealCard({
  entry,
  meal,
  log,
  macros,
  canEat,
  onRecipe,
  onSwap,
  onEaten,
}: {
  entry: PlannedMeal
  meal: Meal | undefined
  log: FoodLog | undefined
  macros: Macros | undefined
  /** Today or earlier: the future can't be logged. */
  canEat: boolean
  onRecipe: () => void
  onSwap: () => void
  onEaten: () => void
}) {
  // Once eaten, show what was logged, even if the plan has changed since
  const servings = log?.servings ?? entry.servings
  const name = log?.name ?? meal?.name ?? 'Removed meal'

  return (
    <section
      aria-label={`${mealSlotLabels[entry.slot]}: ${name}`}
      className={`bg-surface rounded-3xl border p-4 ${log ? 'border-accent' : 'border-transparent'}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone="accent">
          <Icon name={slotIcons[entry.slot]} className="size-3.5" />
          {mealSlotLabels[entry.slot]}
        </Pill>
        {meal && (
          <Pill>
            <Icon name="clock" className="size-3.5" />
            {meal.minutes} min
          </Pill>
        )}
        {meal?.ahead && !log && <Pill>Soak ahead</Pill>}
        {servings !== 1 && <Pill>{servings}× portion</Pill>}
      </div>
      <h2 className="mt-2 text-xl leading-snug font-bold">{name}</h2>
      {macros && (
        <p className="mt-1 flex flex-wrap items-baseline gap-x-4 tabular-nums">
          <span>
            <strong className="text-2xl">{macros.calories}</strong>
            <span className="text-muted text-sm"> kcal</span>
          </span>
          <span>
            <strong className="text-accent text-2xl">{macros.protein} g</strong>
            <span className="text-muted text-sm"> protein</span>
          </span>
        </p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button disabled={!meal} onClick={onRecipe}>
          How to make
        </Button>
        <Button disabled={Boolean(log)} onClick={onSwap}>
          <Icon name="swap" />
          Swap
        </Button>
      </div>
      {(canEat || log) && (
        <Button
          className="mt-2 min-h-12 w-full"
          variant={log ? 'secondary' : 'primary'}
          aria-pressed={Boolean(log)}
          disabled={!meal && !log}
          onClick={onEaten}
        >
          <Icon name="check" />
          {log ? 'Logged · tap to undo' : 'Log eaten'}
        </Button>
      )}
    </section>
  )
}
