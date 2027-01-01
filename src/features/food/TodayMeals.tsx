import { Link } from 'react-router'
import { addDays, formatDate, localDate, weekStartOf } from '../../domain/dates.ts'
import { sumMacros } from '../../domain/nutrition.ts'
import { Card } from '../../ui/Card.tsx'
import { useCurrentHour } from '../../ui/environment.ts'
import { buttonClass } from '../../ui/styles.ts'
import { useAppData } from '../app/appData.ts'
import { useNutrition } from './useNutrition.ts'

/** Today's eating at a glance, or a nudge to plan it. */
export function TodayMeals() {
  const { data } = useAppData()
  const { targets, mealById } = useNutrition()
  const today = localDate(useCurrentHour())
  const thisWeek = weekStartOf(today)
  const day = data.mealPlans
    .find((p) => p.id === thisWeek)
    ?.days.find((d) => d.date === today)
  const nextPlan = data.mealPlans.find((p) => p.id === addDays(thisWeek, 7))
  const logs = data.foodLogs.filter((log) => log.date === today)
  const eaten = sumMacros(logs.map((log) => log.macros))
  const next = day?.meals.find((m) => !logs.some((log) => log.slot === m.slot))

  const link = (label: string) => (
    <Link to="/food" className={`${buttonClass.secondary} mt-3`}>
      {label}
    </Link>
  )

  if (!day) {
    return (
      <Card title="Meals">
        <p>
          {nextPlan
            ? `Your meal plan starts ${formatDate(nextPlan.id, { weekday: 'long', month: 'short', day: 'numeric' })}.`
            : 'Plan next week’s meals and get a grocery list.'}
        </p>
        {link(nextPlan ? 'See meals and groceries' : 'Plan meals')}
      </Card>
    )
  }
  return (
    <Card title="Meals today">
      <p className="text-fg tabular-nums">
        <strong>{eaten.calories}</strong>
        {targets && ` / ${targets.calories}`} kcal · <strong>{eaten.protein}</strong>
        {targets && ` / ${targets.protein}`} g protein
      </p>
      <p className="text-sm">
        {next
          ? `Next: ${mealById.get(next.mealId)?.name ?? 'a meal'}`
          : 'All meals logged.'}
      </p>
      {link('Open food')}
    </Card>
  )
}
