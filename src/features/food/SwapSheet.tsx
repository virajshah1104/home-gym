import { useState } from 'react'
import { foods } from '../../data/foods.ts'
import { meals } from '../../data/meals.ts'
import { swapSuggestions } from '../../domain/mealPrep.ts'
import type { Diet, Meal } from '../../domain/nutrition.ts'
import {
  mealSlotLabels,
  type Macros,
  type PlannedMeal,
} from '../../domain/schemas/nutrition.ts'
import { Button } from '../../ui/Button.tsx'
import { Sheet } from '../../ui/Sheet.tsx'
import { macroLine } from './macroLine.ts'

export function SwapSheet({
  entry,
  exclude,
  diet,
  targets,
  onPick,
  onClose,
}: {
  /** Open while set. */
  entry: PlannedMeal | undefined
  exclude: string[]
  diet: Diet
  targets: Macros
  onPick: (meal: Meal) => void
  onClose: () => void
}) {
  return (
    <Sheet
      title={entry ? `Swap ${mealSlotLabels[entry.slot].toLowerCase()}` : ''}
      open={entry !== undefined}
      onClose={onClose}
    >
      {entry && (
        <Options
          entry={entry}
          exclude={exclude}
          diet={diet}
          targets={targets}
          onPick={onPick}
        />
      )}
    </Sheet>
  )
}

function Options({
  entry,
  exclude,
  diet,
  targets,
  onPick,
}: {
  entry: PlannedMeal
  exclude: string[]
  diet: Diet
  targets: Macros
  onPick: (meal: Meal) => void
}) {
  const [all, setAll] = useState(false)
  const shared = { current: entry, meals, foods, diet, targets }
  const options = all
    ? swapSuggestions({ ...shared, count: meals.length })
    : swapSuggestions({ ...shared, exclude })

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {options.map(({ meal, macros, reason }) => (
          <li key={meal.id}>
            <button
              type="button"
              className="border-line active:bg-line w-full rounded-2xl border px-4 py-3 text-left"
              onClick={() => onPick(meal)}
            >
              <span className="block font-semibold">{meal.name}</span>
              <span className="text-accent block text-sm font-medium">{reason}</span>
              <span className="text-muted block text-sm">{macroLine(macros)}</span>
            </button>
          </li>
        ))}
      </ul>
      {!all && <Button onClick={() => setAll(true)}>See all options</Button>}
    </div>
  )
}
