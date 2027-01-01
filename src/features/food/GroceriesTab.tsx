import { useState } from 'react'
import { Link } from 'react-router'
import { foods } from '../../data/foods.ts'
import { meals } from '../../data/meals.ts'
import { addDays, formatDate } from '../../domain/dates.ts'
import {
  ANY_STORE,
  formatAmount,
  formatCups,
  groceryList,
  groupByStore,
  storeFor,
  type GroceryItem,
  type PantryItem,
} from '../../domain/grocery.ts'
import { nowIso } from '../../domain/ids.ts'
import { aisleLabels } from '../../domain/nutrition.ts'
import { keysOf } from '../../domain/schemas/keys.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Icon } from '../../ui/Icon.tsx'
import { Sheet } from '../../ui/Sheet.tsx'
import { buttonClass } from '../../ui/styles.ts'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'

const amountText = (item: GroceryItem) =>
  `${formatAmount(item.amount, item.per)}${item.cups ? ` (about ${formatCups(item.cups)})` : ''}`

export function GroceriesTab({
  weekStart,
  returnTo,
}: {
  weekStart: string
  /** Where the store settings should come back to. */
  returnTo: string
}) {
  const { store, data } = useAppData()
  const toast = useToast()
  const [filter, setFilter] = useState('all')
  const [moving, setMoving] = useState<GroceryItem>()
  const plan = data.mealPlans.find((p) => p.id === weekStart)
  const range = `${formatDate(weekStart)} – ${formatDate(addDays(weekStart, 6))}`

  if (!plan) {
    return (
      <Card title="No meal plan for this week">
        Create one under Meals and its shopping list appears here.
      </Card>
    )
  }

  const { buy, pantry } = groceryList(plan, meals, foods)
  const shopping = data.profile?.shopping
  const hasStores = Boolean(shopping?.stores.length)
  const groups = groupByStore(buy, foods, shopping)
  const current = groups.find((g) => g.store.id === filter)
  const shown = current ? current.items : buy
  const checked = new Set(plan.checked)
  const left = (items: GroceryItem[]) => items.filter((i) => !checked.has(i.id)).length
  const inBasket = buy.length - left(buy)

  // Within a single store, or with no stores, sort by aisle instead
  const sections =
    hasStores && !current
      ? groups.map((g) => ({ key: g.store.id, title: g.store.name, items: g.items }))
      : keysOf(aisleLabels)
          .map((aisle) => ({
            key: aisle,
            title: aisleLabels[aisle],
            items: shown.filter((item) => item.aisle === aisle),
          }))
          .filter((section) => section.items.length)

  const toggle = (id: string, on: boolean) =>
    void store.updateMealPlan(plan.id, (latest) => ({
      ...latest,
      checked: on
        ? [...new Set([...latest.checked, id])]
        : latest.checked.filter((c) => c !== id),
      updatedAt: nowIso(),
    }))

  const move = async (item: GroceryItem, storeId: string | undefined) => {
    setMoving(undefined)
    const profile = data.profile!
    const itemStores = { ...shopping!.itemStores }
    if (storeId) itemStores[item.id] = storeId
    else delete itemStores[item.id]
    await store.profile.save({
      ...profile,
      shopping: { ...shopping!, itemStores },
      updatedAt: nowIso(),
    })
    toast(`${item.name} moved`)
  }

  const copy = async () => {
    const remaining = (items: GroceryItem[]) => items.filter((i) => !checked.has(i.id))
    const lists = (current ? [current] : groups)
      .filter((g) => remaining(g.items).length)
      .flatMap((g) => [
        '',
        g.store.name,
        ...remaining(g.items).map((i) => `- ${i.name}: ${amountText(i)}`),
      ])
    try {
      await navigator.clipboard.writeText([`Groceries for ${range}`, ...lists].join('\n'))
      toast('List copied')
    } catch {
      toast('Couldn’t copy the list')
    }
  }

  const pill = (id: string, label: string, count: number) => {
    const selected = id === (current?.store.id ?? 'all')
    return (
      <button
        key={id}
        type="button"
        aria-pressed={selected}
        className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-[scale] duration-100 active:scale-95 motion-reduce:transition-none ${
          selected ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface'
        }`}
        onClick={() => setFilter(id)}
      >
        {label} <span className="tabular-nums opacity-70">{count}</span>
      </button>
    )
  }

  return (
    <>
      <div>
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Buy this week</h2>
            <p className="text-muted text-sm">
              {range} · {inBasket} of {buy.length} in the basket
            </p>
          </div>
          <Button className="shrink-0 whitespace-nowrap" onClick={() => void copy()}>
            Copy list
          </Button>
        </div>
        <div
          className="bg-line mt-2 h-1.5 overflow-hidden rounded-full"
          aria-hidden="true"
        >
          <div
            className="bg-accent h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${buy.length ? (inBasket / buy.length) * 100 : 0}%` }}
          />
        </div>
      </div>

      {hasStores ? (
        <div
          role="group"
          aria-label="Store"
          className="bg-bg sticky top-0 z-10 -mx-4 -my-2 flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none]"
        >
          {pill('all', 'All', left(buy))}
          {groups.map((g) => pill(g.store.id, g.store.name, left(g.items)))}
        </div>
      ) : (
        <Card title="Shop store by store">
          <p className="mb-3">
            Add the stores you use and every item is sorted into the right one.
          </p>
          <Link
            to="/settings/stores"
            state={{ from: returnTo }}
            className={buttonClass.secondary}
          >
            Set up stores
          </Link>
        </Card>
      )}

      {sections.map((section) => (
        <Card key={section.key} title={section.title}>
          <ul className="divide-line divide-y">
            {section.items.map((item) => (
              <li key={item.id} className="flex items-center gap-1">
                <Row
                  name={item.name}
                  detail={item.cups ? `about ${formatCups(item.cups)}` : undefined}
                  amount={formatAmount(item.amount, item.per)}
                  checked={checked.has(item.id)}
                  onChange={(on) => toggle(item.id, on)}
                />
                {hasStores && (
                  <button
                    type="button"
                    aria-label={`Change store for ${item.name}`}
                    className="text-muted active:bg-line -mr-2 flex size-11 shrink-0 items-center justify-center rounded-xl"
                    onClick={() => setMoving(item)}
                  >
                    <Icon name="store" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      ))}

      <Pantry items={pantry} checked={checked} onToggle={toggle} />
      {hasStores && (
        <Link
          to="/settings/stores"
          state={{ from: returnTo }}
          className="text-accent inline-flex min-h-11 items-center self-start font-semibold"
        >
          Edit stores
        </Link>
      )}

      <Sheet
        title={moving ? `Buy ${moving.name} at` : ''}
        open={moving !== undefined}
        onClose={() => setMoving(undefined)}
      >
        {moving && (
          <div className="flex flex-col gap-2">
            {[
              ...shopping!.stores,
              ...(shopping!.stores.some((s) => s.kind === 'other') ? [] : [ANY_STORE]),
            ].map((option) => {
              const selected =
                storeFor(moving.id, foods[moving.id], shopping).id === option.id
              return (
                <Button
                  key={option.id}
                  variant={selected ? 'primary' : 'secondary'}
                  aria-pressed={selected}
                  className="min-h-14"
                  onClick={() => void move(moving, option.id)}
                >
                  {option.name}
                </Button>
              )
            })}
            {shopping!.itemStores[moving.id] && (
              <button
                type="button"
                className="text-accent min-h-11 font-semibold"
                onClick={() => void move(moving, undefined)}
              >
                Back to the suggested store
              </button>
            )}
          </div>
        )}
      </Sheet>
    </>
  )
}

/** A large, one-handed tick row. */
function Row({
  name,
  detail,
  amount,
  checked,
  onChange,
}: {
  name: string
  detail?: string
  amount?: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 py-1">
      <input
        type="checkbox"
        className="accent-accent size-6 shrink-0"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span
        className={`min-w-0 flex-1 ${checked ? 'text-muted line-through' : 'text-fg'}`}
      >
        {name}
        {detail && <span className="text-muted block text-xs">{detail}</span>}
      </span>
      {amount && (
        <span
          className={`shrink-0 font-semibold tabular-nums ${checked ? 'text-muted' : 'text-fg'}`}
        >
          {amount}
        </span>
      )}
    </label>
  )
}

function Pantry({
  items,
  checked,
  onToggle,
}: {
  items: PantryItem[]
  checked: ReadonlySet<string>
  onToggle: (id: string, checked: boolean) => void
}) {
  return (
    <details className="bg-surface rounded-2xl px-5 py-2">
      <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-semibold">
        Check pantry first
        <span className="text-muted text-sm font-normal">{items.length} items</span>
      </summary>
      <p className="text-muted text-sm">Basics you may already have. Buy only if low.</p>
      <ul className="divide-line divide-y">
        {items.map((item) => (
          <li key={item.id} className="flex">
            <Row
              name={item.name}
              amount={
                item.amount && item.per ? formatAmount(item.amount, item.per) : undefined
              }
              checked={checked.has(item.id)}
              onChange={(on) => onToggle(item.id, on)}
            />
          </li>
        ))}
      </ul>
    </details>
  )
}
