import { useState } from 'react'
import { Link } from 'react-router'
import { formatDate, localDate } from '../../domain/dates.ts'
import { exerciseTrend, weeklyVolume, type TrendPoint } from '../../domain/progress.ts'
import { daysAgo, weeklyStats } from '../../domain/stats.ts'
import { Card } from '../../ui/Card.tsx'
import { BarChart, LineChart } from '../../ui/Charts.tsx'
import { Chips } from '../../ui/Chips.tsx'
import { useCurrentHour } from '../../ui/environment.ts'
import { Field } from '../../ui/Field.tsx'
import { Stat } from '../../ui/Stat.tsx'
import { buttonClass, inputClass } from '../../ui/styles.ts'
import { useAppData } from '../app/appData.ts'

export function OverviewTab() {
  const { data } = useAppData()
  const now = useCurrentHour()
  const { sessions, sets } = data.history
  const units = data.profile?.units ?? 'lb'
  const library = new Map(data.exercises.map((e) => [e.id, e]))
  const { thisWeek, streak } = weeklyStats(sessions, now)
  const goal = data.profile?.schedule.daysPerWeek
  const last = sessions[0]
  const weeks = weeklyVolume(sessions, sets, library, units, localDate(now))

  return (
    <>
      <dl aria-label="Summary" className="grid grid-cols-2 gap-3">
        <Stat value={sessions.length} label="Workouts done" />
        <Stat value={sets.length} label="Sets logged" />
        <Stat
          value={goal ? `${thisWeek}/${goal}` : thisWeek}
          label="Sessions this week"
        />
        <Stat value={streak} label={streak === 1 ? 'Week in a row' : 'Weeks in a row'} />
      </dl>
      {last ? (
        <>
          <Card title={`Weekly volume (${units})`}>
            <p className="mb-3 text-sm">
              Weight × reps for one dumbbell, by week starting Monday.
            </p>
            <BarChart
              label="Volume per week"
              points={weeks.map((week) => ({
                label: formatDate(week.weekStart, { month: 'numeric', day: 'numeric' }),
                value: week.volume,
              }))}
            />
          </Card>
          <ExerciseProgress />
          <p className="text-muted text-sm">
            Last workout: {last.dayName}, {daysAgo(last.startedAt, now).toLowerCase()}.
          </p>
        </>
      ) : (
        <Card title="Your first workout starts the story">
          <p className="mb-3">
            Finish a workout to see volume, strength trends and records here.
          </p>
          <Link to="/" className={buttonClass.primary}>
            Go to Today
          </Link>
        </Card>
      )}
    </>
  )
}

const metricLabels = {
  orm: 'Est. 1RM',
  weight: 'Top weight',
  volume: 'Volume',
  reps: 'Best reps',
  seconds: 'Longest hold',
}
type Metric = keyof typeof metricLabels

/** Only the measures that mean something for this exercise. */
function metricsFor(trend: TrendPoint[]): Metric[] {
  if (trend.some((p) => p.seconds > 0)) return ['seconds']
  const metrics: Metric[] = []
  if (trend.some((p) => p.orm > 0)) metrics.push('orm')
  if (trend.some((p) => p.weight > 0)) metrics.push('weight')
  if (trend.some((p) => p.volume > 0)) metrics.push('volume')
  metrics.push('reps')
  return metrics
}

function ExerciseProgress() {
  const { data } = useAppData()
  const units = data.profile?.units ?? 'lb'
  const { sessions, sets } = data.history
  const library = new Map(data.exercises.map((e) => [e.id, e]))
  const name = (id: string) => library.get(id)?.name ?? 'Removed exercise'
  const done = [...new Set(sets.map((s) => s.exerciseId))].sort((a, b) =>
    name(a).localeCompare(name(b)),
  )
  const [chosenId, setChosenId] = useState<string>()
  const [chosenMetric, setChosenMetric] = useState<Metric>()
  const id = chosenId && done.includes(chosenId) ? chosenId : done[0]
  if (!id) return null

  const trend = exerciseTrend(id, sessions, sets, library, units)
  const metrics = metricsFor(trend)
  const metric =
    chosenMetric && metrics.includes(chosenMetric) ? chosenMetric : metrics[0]
  const unit = metric === 'seconds' ? 's' : metric === 'reps' ? 'reps' : units

  return (
    <Card title="Exercise progress">
      <div className="flex flex-col gap-3">
        <Field label="Exercise">
          <select
            className={inputClass}
            value={id}
            onChange={(e) => setChosenId(e.target.value)}
          >
            {done.map((exerciseId) => (
              <option key={exerciseId} value={exerciseId}>
                {name(exerciseId)}
              </option>
            ))}
          </select>
        </Field>
        {metrics.length > 1 && (
          <Chips
            hideLabel
            label="Measure"
            options={metrics.map((value) => ({ value, label: metricLabels[value] }))}
            value={metric}
            onChange={setChosenMetric}
          />
        )}
        <LineChart
          label={`${name(id)} ${metricLabels[metric].toLowerCase()}`}
          unit={unit}
          points={trend.map((p) => ({
            label: formatDate(localDate(new Date(p.startedAt))),
            value: p[metric],
          }))}
        />
        {trend.length === 1 && (
          <p className="text-sm">Do it again to start a trend line.</p>
        )}
      </div>
    </Card>
  )
}
