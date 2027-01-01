import { useState } from 'react'
import { totalVolume } from '../../domain/progress.ts'
import { findRecords, type PersonalRecord } from '../../domain/records.ts'
import type { LoggedSet, WorkoutSession } from '../../domain/schemas/workout.ts'
import { formatClock } from '../../domain/timers.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Icon } from '../../ui/Icon.tsx'
import { Pill } from '../../ui/Pill.tsx'
import { useAppData } from '../app/appData.ts'
import { gymName } from '../equipment/useGyms.ts'
import { formatSet } from '../workout/formatSet.ts'
import { describeRecord } from './formatRecord.ts'

const PAGE = 20

export function HistoryTab() {
  const { data } = useAppData()
  const [shown, setShown] = useState(PAGE)
  const { sessions, sets } = data.history
  const library = new Map(data.exercises.map((e) => [e.id, e]))
  const records = findRecords(sessions, sets, library)

  if (!sessions.length) {
    return <Card title="No workouts yet">Finished workouts are listed here.</Card>
  }
  return (
    <>
      <ul className="flex flex-col gap-2">
        {sessions.slice(0, shown).map((session) => (
          <SessionRow
            key={session.id}
            session={session}
            sets={sets.filter((set) => set.sessionId === session.id)}
            records={records.get(session.id) ?? []}
          />
        ))}
      </ul>
      {sessions.length > shown && (
        <Button onClick={() => setShown(shown + PAGE)}>Show older workouts</Button>
      )}
    </>
  )
}

function SessionRow({
  session,
  sets,
  records,
}: {
  session: WorkoutSession
  sets: LoggedSet[]
  records: PersonalRecord[]
}) {
  const { data } = useAppData()
  const [open, setOpen] = useState(false)
  const units = data.profile?.units ?? 'lb'
  const library = new Map(data.exercises.map((e) => [e.id, e]))
  const gym = data.equipmentProfiles.find((p) => p.id === session.activeGymProfileId)
  const started = new Date(session.startedAt)
  const seconds =
    (Date.parse(session.completedAt ?? session.startedAt) - started.getTime()) / 1000
  const volume = totalVolume(sets, library, units)
  const ordered = [...sets].sort((a, b) => a.completedAt.localeCompare(b.completedAt))
  const exerciseIds = [...new Set(ordered.map((set) => set.exerciseId))]

  return (
    <li className="bg-surface rounded-2xl">
      <button
        type="button"
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left"
        onClick={() => setOpen(!open)}
      >
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">
            {session.dayName} ·{' '}
            {started.toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
          </span>
          <span className="text-muted block text-sm">
            {formatClock(seconds)} · {sets.length} {sets.length === 1 ? 'set' : 'sets'}
            {volume > 0 && ` · ${volume.toLocaleString()} ${units}`}
          </span>
          <span className="flex flex-wrap gap-1.5 pt-1.5">
            <Pill>{gym ? gymName(gym) : 'Removed gym'}</Pill>
            {records.length > 0 && (
              <Pill tone="accent">
                <Icon name="trophy" className="size-3.5" />
                {records.length} {records.length === 1 ? 'record' : 'records'}
              </Pill>
            )}
          </span>
        </span>
        <Icon
          name={open ? 'down' : 'chevron'}
          className="text-muted size-4 self-center"
        />
      </button>
      {open && (
        <div className="border-line flex flex-col gap-3 border-t px-4 py-3">
          {exerciseIds.map((exerciseId) => (
            <div key={exerciseId}>
              <p className="font-semibold">
                {library.get(exerciseId)?.name ?? 'Removed exercise'}
              </p>
              <p className="text-muted text-sm">
                {ordered
                  .filter((set) => set.exerciseId === exerciseId)
                  .map(
                    (set) =>
                      `${formatSet(set, units)}${set.notes ? ` (${set.notes})` : ''}`,
                  )
                  .join(', ')}
              </p>
              {records
                .filter((record) => record.exerciseId === exerciseId)
                .map((record) => (
                  <p key={record.kind} className="text-accent text-sm">
                    {describeRecord(record, units)}
                  </p>
                ))}
            </div>
          ))}
        </div>
      )}
    </li>
  )
}
