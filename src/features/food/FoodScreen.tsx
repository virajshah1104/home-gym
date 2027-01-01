import { useSearchParams } from 'react-router'
import { addDays, formatDate, localDate, weekStartOf } from '../../domain/dates.ts'
import { Chips } from '../../ui/Chips.tsx'
import { useCurrentHour } from '../../ui/environment.ts'
import { Screen } from '../../ui/Screen.tsx'
import { TipCard } from '../../ui/TipCard.tsx'
import { useAppData } from '../app/appData.ts'
import { GroceriesTab } from './GroceriesTab.tsx'
import { MealsTab } from './MealsTab.tsx'
import { TargetsTab } from './TargetsTab.tsx'

const tabs = [
  { value: 'meals', label: 'Meals' },
  { value: 'groceries', label: 'Groceries' },
  { value: 'targets', label: 'Targets' },
] as const
type Tab = (typeof tabs)[number]['value']

export function FoodScreen() {
  const { data } = useAppData()
  const today = localDate(useCurrentHour())
  // Kept in the address, so coming back from settings returns to the same place
  const [params, setParams] = useSearchParams()
  const thisWeek = weekStartOf(today)
  const nextWeek = addDays(thisWeek, 7)
  const tab = tabs.find((t) => t.value === params.get('tab'))?.value ?? 'meals'
  // Opens on this week if it has a plan, otherwise on the one to plan next
  const week =
    [thisWeek, nextWeek].find((w) => w === params.get('week')) ??
    (data.mealPlans.some((p) => p.id === thisWeek) ? thisWeek : nextWeek)
  const show = (next: { tab?: Tab; week?: string }) =>
    setParams({ tab, week, ...next }, { replace: true })

  return (
    <Screen title="Food">
      <TipCard id="food" />
      <Chips
        segmented
        hideLabel
        label="View"
        options={[...tabs]}
        value={tab}
        onChange={(value) => show({ tab: value })}
      />
      {tab !== 'targets' && (
        <Chips
          segmented
          hideLabel
          label="Week"
          options={[
            { value: thisWeek, label: `This week · ${formatDate(thisWeek)}` },
            { value: nextWeek, label: `Next week · ${formatDate(nextWeek)}` },
          ]}
          value={week}
          onChange={(value) => show({ week: value })}
        />
      )}
      {tab === 'meals' && <MealsTab key={week} weekStart={week} today={today} />}
      {tab === 'groceries' && (
        <GroceriesTab
          key={week}
          weekStart={week}
          returnTo={`/food?tab=groceries&week=${week}`}
        />
      )}
      {tab === 'targets' && <TargetsTab />}
    </Screen>
  )
}
