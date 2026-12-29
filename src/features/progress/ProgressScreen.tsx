import { useState } from 'react'
import { Link } from 'react-router'
import { daysAgo, weeklyStats } from '../../domain/stats.ts'
import { Card } from '../../ui/Card.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { Stat } from '../../ui/Stat.tsx'
import { buttonClass } from '../../ui/styles.ts'
import { useAppData } from '../app/appData.ts'

export function ProgressScreen() {
  const { data } = useAppData()
  const [now] = useState(() => new Date())
  const { sessions, sets } = data.history
  const { thisWeek, streak } = weeklyStats(sessions, now)
  const goal = data.profile?.schedule.daysPerWeek
  const last = sessions[0]

  return (
    <Screen title="Progress">
      <dl aria-label="Summary" className="grid grid-cols-2 gap-3">
        <Stat value={sessions.length} label="Workouts done" />
        <Stat value={sets} label="Sets logged" />
        <Stat
          value={goal ? `${thisWeek}/${goal}` : thisWeek}
          label="Sessions this week"
        />
        <Stat value={streak} label={streak === 1 ? 'Week in a row' : 'Weeks in a row'} />
      </dl>
      {last ? (
        <Card title="Charts are next">
          <p>
            Last workout: {last.dayName}, {daysAgo(last.startedAt, now).toLowerCase()}.
          </p>
          <p>History, volume, records and body weight trends arrive in Phase 4.</p>
        </Card>
      ) : (
        <Card title="Your first workout starts the story">
          <p className="mb-3">
            Finish a workout and these numbers come alive. Charts arrive in Phase 4.
          </p>
          <Link to="/" className={buttonClass.primary}>
            Go to Today
          </Link>
        </Card>
      )}
    </Screen>
  )
}
