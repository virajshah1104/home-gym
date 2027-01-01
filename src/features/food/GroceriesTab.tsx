import { foods } from '../../data/foods.ts'
import { meals } from '../../data/meals.ts'
import { addDays, formatDate } from '../../domain/dates.ts'
import { nowIso } from '../../domain/ids.ts'
import { aisleLabels, formatAmount, groceryList } from '../../domain/nutrition.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Checkbox } from '../../ui/Field.tsx'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'

export function GroceriesTab({ weekStart }: { weekStart: string }) {
  const { store, data } = useAppData()
  const toast = useToast()
  const plan = data.mealPlans.find((p) => p.id === weekStart)
  const range = `${formatDate(weekStart)} – ${formatDate(addDays(weekStart, 6))}`

  if (!plan) {
    return (
      <Card title="No meal plan for this week">
        Create one under Meals and its shopping list appears here.
      </Card>
    )
  }

  const { groups, seasoning } = groceryList(plan, meals, foods)
  const toggle = (id: string, checked: boolean) =>
    void store.mealPlans.save({
      ...plan,
      checked: checked ? [...plan.checked, id] : plan.checked.filter((c) => c !== id),
      updatedAt: nowIso(),
    })

  const asText = () =>
    [
      `Groceries for ${range}`,
      ...groups.flatMap(({ aisle, items }) =>
        items.length
          ? [
              '',
              aisleLabels[aisle],
              ...items.map((i) => `- ${i.name}: ${formatAmount(i.amount, i.per)}`),
            ]
          : [],
      ),
      '',
      `Check you have: ${seasoning.join(', ')}`,
    ].join('\n')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(asText())
      toast('List copied')
    } catch {
      toast('Couldn’t copy the list')
    }
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted text-sm">
          Everything for {range}. Tick what you already have.
        </p>
        <Button className="shrink-0 whitespace-nowrap" onClick={() => void copy()}>
          Copy list
        </Button>
      </div>
      {groups.map(({ aisle, items }) =>
        items.length ? (
          <Card key={aisle} title={aisleLabels[aisle]}>
            <ul className="divide-line divide-y">
              {items.map((item) => (
                <li key={item.id}>
                  <Checkbox
                    label={
                      <span
                        className={
                          plan.checked.includes(item.id) ? 'text-muted line-through' : ''
                        }
                      >
                        {item.name}
                        <span className="text-muted pl-2 tabular-nums">
                          {formatAmount(item.amount, item.per)}
                        </span>
                      </span>
                    }
                    checked={plan.checked.includes(item.id)}
                    onChange={(checked) => toggle(item.id, checked)}
                  />
                </li>
              ))}
            </ul>
          </Card>
        ) : null,
      )}
      <Card title="Spices and basics">
        <p>Check you have: {seasoning.join(', ')}.</p>
      </Card>
    </>
  )
}
