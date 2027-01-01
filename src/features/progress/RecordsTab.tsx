import { localDate, formatDate } from '../../domain/dates.ts'
import { personalBests } from '../../domain/records.ts'
import type { LoggedSet } from '../../domain/schemas/workout.ts'
import { formatWeight } from '../../domain/units.ts'
import { Card } from '../../ui/Card.tsx'
import { useAppData } from '../app/appData.ts'
import { formatSet } from '../workout/formatSet.ts'
import { formatMax } from './formatRecord.ts'

export function RecordsTab() {
  const { data } = useAppData()
  const units = data.profile?.units ?? 'lb'
  const library = new Map(data.exercises.map((e) => [e.id, e]))
  const bests = personalBests(data.history.sets, library)
  const when = (set: LoggedSet) =>
    formatDate(localDate(new Date(set.completedAt)), {
      month: 'short',
      day: 'numeric',
    })

  if (!bests.length) {
    return <Card title="No records yet">Your best sets show up here.</Card>
  }
  return (
    <>
      <p className="text-muted text-sm">
        Your best set of each kind. Estimated 1RM uses sets of up to 15 reps, and bands
        have no weight record.
      </p>
      {bests.map(({ exerciseId, heaviest, max, mostReps, longestHold, sessions }) => {
        const rows: [string, string, LoggedSet][] = []
        if (heaviest?.weight) {
          rows.push([
            'Heaviest',
            `${formatWeight({ value: heaviest.weight, unit: heaviest.unit }, units)}${heaviest.reps ? ` × ${heaviest.reps}` : ''}`,
            heaviest,
          ])
        }
        if (max) rows.push(['Est. 1RM', formatMax(max.kg, units), max.set])
        if (mostReps?.reps) {
          rows.push(['Most reps', formatSet(mostReps, units), mostReps])
        }
        if (longestHold) {
          rows.push(['Longest hold', formatSet(longestHold, units), longestHold])
        }
        return (
          <Card
            key={exerciseId}
            title={library.get(exerciseId)?.name ?? 'Removed exercise'}
          >
            <dl className="flex flex-col gap-1">
              {rows.map(([label, value, set]) => (
                <div key={label} className="flex items-baseline justify-between gap-3">
                  <dt>{label}</dt>
                  <dd className="text-fg text-right font-semibold tabular-nums">
                    {value}
                    <span className="text-muted pl-2 text-xs font-normal">
                      {when(set)}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="pt-2 text-xs">
              Trained {sessions} {sessions === 1 ? 'time' : 'times'}
            </p>
          </Card>
        )
      })}
    </>
  )
}
