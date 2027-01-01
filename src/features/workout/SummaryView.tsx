import { Link } from 'react-router'
import { dayAt } from '../../domain/planEngine.ts'
import { formatClock } from '../../domain/timers.ts'
import type { WorkoutSummary } from '../../domain/workout.ts'
import { Icon } from '../../ui/Icon.tsx'
import { buttonClass } from '../../ui/styles.ts'
import { useAppData } from '../app/appData.ts'

export type FinishedWorkout = WorkoutSummary & {
  /** New personal records, already worded. */
  records: { name: string; text: string }[]
}

export function SummaryView({ summary }: { summary: FinishedWorkout }) {
  const { data } = useAppData()
  const plan = data.plans.find((p) => p.id === data.settings.activeEquipmentProfileId)
  const next = plan && dayAt(plan, data.settings.nextDayIndex)
  const stats = [
    ['Duration', formatClock(summary.durationSeconds)],
    [
      'Sets',
      summary.setsDone > summary.setsPlanned
        ? `${summary.setsDone} (target: ${summary.setsPlanned})`
        : `${summary.setsDone} / ${summary.setsPlanned}`,
    ],
    ['Volume', `${summary.volume.toLocaleString()} ${summary.units}`],
  ]

  return (
    <div className="fixed top-0 right-(--music-right) bottom-(--music-bottom) left-0 flex flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4 pt-10 text-center">
          <p className="text-accent text-sm font-bold tracking-wider uppercase">
            {summary.dayName}
          </p>
          <h1 className="text-4xl font-extrabold">Workout done</h1>
          {summary.records.length > 0 && (
            <section
              aria-label="New records"
              className="border-accent rounded-2xl border p-4"
            >
              <h2 className="text-accent flex items-center justify-center gap-2 text-lg font-bold">
                <Icon name="trophy" />
                {summary.records.length === 1
                  ? 'New personal record'
                  : `${summary.records.length} new personal records`}
              </h2>
              <ul className="mt-2 space-y-2">
                {summary.records.map((record) => (
                  <li key={record.name + record.text}>
                    <span className="block font-semibold">{record.name}</span>
                    <span className="text-muted block text-sm">{record.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <dl className="grid gap-2">
            {stats.map(([label, value]) => (
              <div key={label} className="bg-surface rounded-2xl p-4">
                <dt className="text-muted text-sm">{label}</dt>
                <dd className="text-3xl font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-muted text-sm">
            Volume is weight × reps for one dumbbell, counting both sides. Bands aren’t
            included.
          </p>
          {next && <p className="text-lg">Next up: {next.name}</p>}
        </div>
      </main>
      <footer className="mx-auto w-full max-w-xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <Link to="/" className={`${buttonClass.primary} min-h-14 w-full text-lg`}>
          Done
        </Link>
      </footer>
    </div>
  )
}
