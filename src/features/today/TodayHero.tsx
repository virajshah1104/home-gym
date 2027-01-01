import { daysAgo, weeklyStats } from '../../domain/stats.ts'
import { useCurrentHour } from '../../ui/environment.ts'
import { Icon } from '../../ui/Icon.tsx'
import { Pill } from '../../ui/Pill.tsx'
import { useAppData } from '../app/appData.ts'
import { GymBadge } from '../equipment/GymBadge.tsx'

function greeting(hour: number) {
  if (hour < 5) return 'Late session'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/** The date, a greeting, the active gym and how the week is going. */
export function TodayHero() {
  const { data } = useAppData()
  const now = useCurrentHour()
  const { history, profile } = data
  const last = history.sessions[0]
  const { thisWeek } = weeklyStats(history.sessions, now)
  const goal = profile?.schedule.daysPerWeek

  return (
    <section aria-label="Overview" className="flex flex-col gap-3">
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-muted min-w-0 text-sm font-medium">
            {now.toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
          <GymBadge />
        </div>
        <p className="text-2xl font-extrabold break-words">
          {greeting(now.getHours())}
          {profile?.displayName ? `, ${profile.displayName}` : ''}
        </p>
      </div>
      {last && (
        <p className="flex flex-wrap gap-2">
          <Pill tone="accent">
            <Icon name="check" className="size-3.5" />
            {thisWeek}
            {goal ? ` of ${goal}` : ''} this week
          </Pill>
          <Pill>
            Last: {last.dayName} · {daysAgo(last.startedAt, now)}
          </Pill>
        </p>
      )}
    </section>
  )
}
