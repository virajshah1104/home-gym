import { useState } from 'react'
import { addDays, formatDate, localDate, weekStartOf } from '../../domain/dates.ts'
import { Chips } from '../../ui/Chips.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { useAppData } from '../app/appData.ts'
import { GroceriesTab } from './GroceriesTab.tsx'
import { MealsTab } from './MealsTab.tsx'
import { TargetsTab } from './TargetsTab.tsx'

const tabs = [
  { value: 'meals', label: 'Meals' },
  { value: 'groceries', label: 'Groceries' },
  { value: 'targets', label: 'Targets' },
] as const

export function FoodScreen() {
  const { data } = useAppData()
  const [today] = useState(() => localDate(new Date()))
  const thisWeek = weekStartOf(today)
  const nextWeek = addDays(thisWeek, 7)
  const [tab, setTab] = useState<(typeof tabs)[number]['value']>('meals')
  // Opens on this week if it has a plan, otherwise on the one to plan next
  const [week, setWeek] = useState(() =>
    data.mealPlans.some((p) => p.id === thisWeek) ? thisWeek : nextWeek,
  )

  return (
    <Screen title="Food">
      <Chips
        segmented
        hideLabel
        label="View"
        options={[...tabs]}
        value={tab}
        onChange={setTab}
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
          onChange={setWeek}
        />
      )}
      {tab === 'meals' && <MealsTab key={week} weekStart={week} today={today} />}
      {tab === 'groceries' && <GroceriesTab weekStart={week} />}
      {tab === 'targets' && <TargetsTab />}
    </Screen>
  )
}
