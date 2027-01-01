import { foods } from '../../data/foods.ts'
import { formatAmount } from '../../domain/grocery.ts'
import { mealMacros, type Meal } from '../../domain/nutrition.ts'
import { Icon } from '../../ui/Icon.tsx'
import { Pill } from '../../ui/Pill.tsx'
import { Sheet } from '../../ui/Sheet.tsx'
import { Stepper } from '../../ui/Stepper.tsx'

export function RecipeSheet({
  meal,
  servings,
  locked,
  onServings,
  onClose,
}: {
  /** Open while set. */
  meal: Meal | undefined
  servings: number
  /** Eaten meals keep the portion they were logged with. */
  locked: boolean
  onServings: (servings: number) => void
  onClose: () => void
}) {
  const macros = meal && mealMacros(meal, foods, servings)

  return (
    <Sheet title={meal?.name ?? ''} open={meal !== undefined} onClose={onClose}>
      {meal && macros && (
        <div className="flex flex-col gap-4">
          <p className="flex flex-wrap gap-2">
            <Pill>
              <Icon name="clock" className="size-3.5" />
              {meal.minutes} min
            </Pill>
            <Pill>{macros.calories} kcal</Pill>
            <Pill tone="accent">{macros.protein} g protein</Pill>
          </p>
          {meal.ahead && (
            <p className="border-accent rounded-xl border p-3">
              <strong className="text-accent">Plan ahead: </strong>
              {meal.ahead}
            </p>
          )}
          <ol className="flex flex-col gap-3">
            {meal.steps.map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="bg-accent text-on-accent flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold">
                  {index + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
          <section>
            <h3 className="text-accent mb-1 text-xs font-bold tracking-wider uppercase">
              Ingredients
            </h3>
            <ul>
              {Object.entries(meal.ingredients).map(([id, amount]) => (
                <li key={id} className="flex justify-between gap-3 py-0.5">
                  <span>{foods[id].name}</span>
                  <span className="text-muted tabular-nums">
                    {formatAmount(amount * servings, foods[id].per)}
                  </span>
                </li>
              ))}
            </ul>
            {meal.seasoning.length > 0 && (
              <p className="text-muted pt-1 text-sm">
                Season with {meal.seasoning.join(', ').toLowerCase()}.
              </p>
            )}
          </section>
          {!locked && (
            <Stepper
              label="Portion"
              value={`${servings}×`}
              canDecrease={servings > 0.25}
              canIncrease={servings < 4}
              onStep={(direction) => onServings(servings + 0.25 * direction)}
            />
          )}
        </div>
      )}
    </Sheet>
  )
}
