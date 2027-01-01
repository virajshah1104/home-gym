import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { capabilitiesOf, missingFor } from '../../domain/equipment.ts'
import { newId, nowIso } from '../../domain/ids.ts'
import { loadFor, stepWeight } from '../../domain/load.ts'
import { pinExercise } from '../../domain/planEngine.ts'
import { progressionHint } from '../../domain/progression.ts'
import { findRecords } from '../../domain/records.ts'
import { capabilityLabels } from '../../domain/schemas/equipment.ts'
import type { Exercise } from '../../domain/schemas/exercise.ts'
import type { SetDraft, WorkoutSession } from '../../domain/schemas/workout.ts'
import { formatClock, timerState } from '../../domain/timers.ts'
import { formatWeight } from '../../domain/units.ts'
import {
  adjustRest,
  cancelHold,
  goToExercise,
  nextEntry,
  nextUnfinished,
  setsInSlot,
  skipRest,
  startHold,
  summarize,
  swapExercise,
  swapOptions,
  updateDraft,
  type ActiveWorkout,
} from '../../domain/workout.ts'
import { Button } from '../../ui/Button.tsx'
import { unlockAudio, useChimeAt, useChimeOn } from '../../ui/chime.ts'
import { Icon } from '../../ui/Icon.tsx'
import { Sheet } from '../../ui/Sheet.tsx'
import { Stepper } from '../../ui/Stepper.tsx'
import { inputClass } from '../../ui/styles.ts'
import { TimerRing } from '../../ui/TimerRing.tsx'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'
import { DemoCard } from '../guide/DemoCard.tsx'
import { GuideSheet } from '../guide/GuideSheet.tsx'
import { describeRecord } from '../progress/formatRecord.ts'
import { formatSet } from './formatSet.ts'
import { SessionList } from './SessionList.tsx'
import type { FinishedWorkout } from './SummaryView.tsx'
import { SwapList } from './SwapList.tsx'
import { useNow } from './useNow.ts'
import { useWakeLock } from './useWakeLock.ts'

/** A second tap this soon after logging is almost certainly a mistake. */
const DOUBLE_TAP_MS = 800

export function ActiveWorkoutView({
  workout,
  onFinished,
}: {
  workout: ActiveWorkout
  onFinished: (summary: FinishedWorkout) => void
}) {
  const { store, data } = useAppData()
  const navigate = useNavigate()
  const now = useNow()
  const screenOn = useWakeLock()
  const toast = useToast()
  const [sheet, setSheet] = useState<'list' | 'swap' | 'guide'>()
  const [error, setError] = useState<string>()
  const lastLogged = useRef(-DOUBLE_TAP_MS)

  const { session, sets, previous } = workout
  const exerciseById = new Map(data.exercises.map((e) => [e.id, e]))
  const units = data.profile?.units ?? 'lb'
  const items = data.equipment.filter((i) => i.profileId === session.activeGymProfileId)
  const capabilities = capabilitiesOf(items)

  const index = Math.min(session.currentIndex, session.exercises.length - 1)
  const item = session.exercises[index]
  const exercise = exerciseById.get(item.exerciseId)
  const timed = exercise?.tracking === 'duration'
  const load = loadFor(exercise ?? { requires: [] }, items, units)
  const draft = session.drafts[item.slotId]
  const entry = nextEntry(item, sets, previous[item.exerciseId] ?? [], draft, load)
  const logged = setsInSlot(sets, item.slotId)
  const lastTime = previous[item.exerciseId] ?? []
  const missing = exercise ? missingFor(exercise, capabilities) : []
  const allDone = nextUnfinished(session, sets) === null
  const rest = session.rest && timerState(session.rest, now)
  const hold = session.hold?.slotId === item.slotId ? timerState(session.hold, now) : null
  const { sets: plannedSets, reps, holdSeconds, lowerSeconds } = item.prescription
  const hint =
    exercise &&
    progressionHint({
      previous: lastTime,
      prescription: item.prescription,
      exercise,
      load,
      units,
    })
  const chime = useChimeOn()
  useChimeAt(session.rest?.endsAt, chime)
  useChimeAt(session.hold?.endsAt, chime)

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action()
      setError(undefined)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  const update = (change: (s: WorkoutSession, at: string) => WorkoutSession) =>
    void run(() => store.updateWorkout(session.id, (s) => change(s, nowIso())))

  // Works from the stored draft, so quick repeated taps all count
  const editDraft = (change: (stored: SetDraft) => SetDraft) =>
    update((s, at) =>
      updateDraft(s, item.slotId, change(s.drafts[item.slotId] ?? {}), at),
    )

  const log = ({ timeStamp }: { timeStamp: number }) => {
    if (timeStamp - lastLogged.current < DOUBLE_TAP_MS) return
    lastLogged.current = timeStamp
    if (chime) unlockAudio()
    const at = nowIso()
    let seconds = entry.seconds
    if (session.hold?.slotId === item.slotId) {
      const state = timerState(session.hold, Date.parse(at))
      // A finished timer counts in full; stopping early counts the time held
      if (state.waitingSeconds === 0) {
        seconds = state.done ? state.totalSeconds : Math.max(1, state.elapsedSeconds)
      }
    }
    void run(async () => {
      await store.logSet(session.id, {
        id: newId(),
        slotId: item.slotId,
        weight: entry.weight,
        unit: units,
        reps: timed ? null : entry.reps,
        durationSeconds: timed ? seconds : null,
        notes: draft?.notes,
        now: at,
      })
      toast(`Set ${logged.length + 1} logged`)
    })
  }

  const removeSet = (setId: string, setNumber: number) => {
    if (!window.confirm(`Remove set ${setNumber}?`)) return
    void run(async () => {
      await store.removeSet(session.id, setId, nowIso())
      toast('Set removed')
    })
  }

  const swap = (next: Exercise, saveToPlan: boolean) => {
    setSheet(undefined)
    void run(async () => {
      await store.updateWorkout(session.id, (s) =>
        swapExercise(s, item.slotId, next.id, nowIso()),
      )
      const plan = data.plans.find((p) => p.id === session.activeGymProfileId)
      if (saveToPlan && plan) {
        await store.plans.save(pinExercise(plan, item.slotId, next.id, nowIso()))
      }
      toast(
        saveToPlan && plan
          ? `Swapped to ${next.name}, plan updated`
          : `Swapped to ${next.name}`,
      )
    })
  }

  const finish = () => {
    const planned = session.exercises.reduce((n, e) => n + e.prescription.sets, 0)
    if (
      !allDone &&
      !window.confirm(`Finish now? ${sets.length} of ${planned} sets are logged.`)
    )
      return
    setSheet(undefined)
    const at = nowIso()
    const records =
      findRecords(
        [...data.history.sessions, session],
        [...data.history.sets, ...sets],
        exerciseById,
      ).get(session.id) ?? []
    const summary: FinishedWorkout = {
      ...summarize(session, sets, exerciseById, units, at),
      records: records.map((record) => ({
        name: exerciseById.get(record.exerciseId)?.name ?? 'Removed exercise',
        text: describeRecord(record, units),
      })),
    }
    void run(async () => {
      await store.finishWorkout(session.id, at)
      onFinished(summary)
    })
  }

  const discard = () => {
    if (!window.confirm('Discard this workout? Its sets won’t count.')) return
    void run(async () => {
      await store.discardWorkout(session.id, nowIso())
      toast('Workout discarded')
      await navigate('/')
    })
  }

  const target = timed
    ? `${holdSeconds} s hold`
    : `${reps[0]}–${reps[1]} reps${exercise?.perSide ? ' per side' : ''}`
  const dumbbellWeight =
    exercise?.requires.includes('dumbbells') && entry.weight
      ? formatWeight(entry.weight, units)
      : undefined

  return (
    <div className="sideways:grid sideways:grid-cols-2 sideways:grid-rows-[auto_minmax(0,1fr)] fixed inset-0 flex flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <header className="border-line sideways:col-span-2 shrink-0 border-b pt-[env(safe-area-inset-top)] select-none">
        <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-2 px-4">
          <Link to="/" className="text-accent inline-flex min-h-12 w-24 items-center">
            ‹ Today
          </Link>
          <p className="font-semibold tabular-nums" aria-label="Workout time">
            {formatClock((now - Date.parse(session.startedAt)) / 1000)}
          </p>
          <p className="text-muted w-24 text-right text-xs">
            {screenOn ? 'Screen stays on' : 'Screen may lock'}
          </p>
        </div>
        <div className="mx-auto flex w-full max-w-xl gap-1 px-4 pb-2" aria-hidden="true">
          {session.exercises.map((e, i) => (
            <span
              key={e.slotId}
              className={`h-1 flex-1 rounded-full ${
                setsInSlot(sets, e.slotId).length >= e.prescription.sets
                  ? 'bg-accent'
                  : i === index
                    ? 'bg-fg'
                    : 'bg-line'
              }`}
            />
          ))}
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="short:gap-2 short:p-3 mx-auto flex w-full max-w-xl flex-col gap-3 p-4">
          <div>
            <p className="text-accent text-xs font-bold tracking-wider uppercase">
              Exercise {index + 1} of {session.exercises.length} · {item.label}
            </p>
            <h1 className="short:text-2xl text-3xl leading-tight font-extrabold">
              {exercise?.name ?? 'Removed exercise'}
            </h1>
            <p className="text-muted">
              <strong className="text-fg">
                {logged.length < plannedSets
                  ? `Set ${logged.length + 1} of ${plannedSets}`
                  : logged.length === plannedSets
                    ? `${plannedSets} of ${plannedSets} sets done`
                    : `${logged.length} sets done (target: ${plannedSets})`}
              </strong>{' '}
              · {target}
              {!timed && lowerSeconds && ` · lower for ${lowerSeconds} s`}
            </p>
            {missing.length > 0 && (
              <p className="text-warn">
                Needs {missing.map((c) => capabilityLabels[c].toLowerCase()).join(', ')}.
                Swap it for something you have.
              </p>
            )}
          </div>

          {rest && (
            <section aria-label="Rest" className="flex items-center justify-center gap-6">
              <TimerRing
                fraction={rest.fraction}
                label={rest.done ? 'Go!' : formatClock(rest.remainingSeconds)}
                caption={rest.done ? 'rest over' : 'rest'}
              />
              <div className="flex flex-col gap-2">
                <Button
                  className="short:min-h-12 min-h-14 w-28"
                  onClick={() => update((s, at) => adjustRest(s, 30, at))}
                >
                  +30 s
                </Button>
                <Button
                  className="short:min-h-12 min-h-14 w-28"
                  onClick={() => update(skipRest)}
                >
                  {rest.done ? 'Dismiss' : 'Skip'}
                </Button>
              </div>
            </section>
          )}

          {hold && (
            <section aria-label="Hold" className="flex items-center justify-center gap-6">
              <TimerRing
                fraction={hold.fraction}
                label={
                  hold.waitingSeconds
                    ? String(hold.waitingSeconds)
                    : hold.done
                      ? 'Done'
                      : formatClock(hold.remainingSeconds)
                }
                caption={
                  hold.waitingSeconds ? 'get ready' : hold.done ? 'log it' : 'hold'
                }
              />
              <Button className="min-h-14 w-28" onClick={() => update(cancelHold)}>
                Cancel
              </Button>
            </section>
          )}

          {exercise && (
            <DemoCard
              key={exercise.id}
              exercise={exercise}
              compact={Boolean(rest || hold)}
              paused={sheet !== undefined}
              lowerSeconds={lowerSeconds ?? 3}
              weight={dumbbellWeight}
              onOpen={() => setSheet('guide')}
            />
          )}

          {logged.length > 0 && (
            <ul aria-label="Logged sets" className="flex flex-wrap gap-2">
              {logged.map((set) => (
                <li key={set.id}>
                  <button
                    type="button"
                    aria-label={`Remove set ${set.setNumber}: ${formatSet(set, units)}`}
                    className="bg-surface border-line min-h-11 rounded-full border px-4 text-sm"
                    onClick={() => removeSet(set.id, set.setNumber)}
                  >
                    <span className="text-muted">{set.setNumber}.</span>{' '}
                    {formatSet(set, units)}
                    {set.notes && ` · ${set.notes}`}
                    <span className="text-muted pl-2" aria-hidden="true">
                      ✕
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {lastTime.length > 0 && (
            <div className="text-sm">
              <p className="text-muted">
                Last time: {lastTime.map((set) => formatSet(set, units)).join(', ')}
              </p>
              {hint && logged.length < plannedSets && (
                <p className="text-accent">{hint}</p>
              )}
            </div>
          )}

          <NoteField
            key={`${item.slotId}-${logged.length}`}
            initial={draft?.notes ?? ''}
            onChange={(notes) => editDraft(() => ({ notes }))}
          />

          {error && (
            <p role="alert" className="text-danger">
              {error}
            </p>
          )}
        </div>
      </main>

      <footer className="border-line sideways:min-h-0 sideways:overflow-y-auto sideways:border-t-0 sideways:border-l shrink-0 border-t pb-[env(safe-area-inset-bottom)] select-none">
        <div className="short:p-2 mx-auto flex w-full max-w-xl flex-col gap-2 p-3">
          {load.kind !== 'none' && (
            <Stepper
              label={load.kind === 'options' && load.bands ? 'Band' : 'Weight'}
              value={entry.weight ? formatWeight(entry.weight, units) : '—'}
              canDecrease={
                entry.weight !== null &&
                stepWeight(load, entry.weight, -1) !== entry.weight
              }
              canIncrease={stepWeight(load, entry.weight, 1) !== entry.weight}
              onStep={(direction) =>
                editDraft((stored) => ({
                  weight: stepWeight(
                    load,
                    stored.weight !== undefined ? stored.weight : entry.weight,
                    direction,
                  ),
                }))
              }
            />
          )}
          {timed ? (
            <Stepper
              label={exercise?.perSide ? 'Seconds per side' : 'Seconds'}
              value={`${entry.seconds} s`}
              canDecrease={entry.seconds > 5}
              onStep={(direction) =>
                editDraft((stored) => ({
                  seconds: Math.min(
                    3600,
                    Math.max(5, (stored.seconds ?? entry.seconds) + 5 * direction),
                  ),
                }))
              }
            />
          ) : (
            <Stepper
              label={exercise?.perSide ? 'Reps per side' : 'Reps'}
              value={String(entry.reps)}
              canDecrease={entry.reps > 1}
              onStep={(direction) =>
                editDraft((stored) => ({
                  reps: Math.min(
                    1000,
                    Math.max(1, (stored.reps ?? entry.reps) + direction),
                  ),
                }))
              }
            />
          )}

          {timed && !hold && !allDone && (
            <Button
              className="min-h-14 text-lg"
              onClick={() =>
                update((s, at) => startHold(s, item.slotId, entry.seconds, at))
              }
            >
              Start {entry.seconds} s timer
            </Button>
          )}

          {allDone ? (
            <>
              <Button
                variant="primary"
                className="short:min-h-16 min-h-20 text-2xl"
                onClick={finish}
              >
                FINISH WORKOUT
              </Button>
              <Button onClick={log}>Log an extra set</Button>
            </>
          ) : (
            <Button
              variant="primary"
              className="short:min-h-16 min-h-20 text-2xl"
              onClick={log}
            >
              LOG SET
            </Button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => setSheet('swap')}>
              <Icon name="swap" />
              Swap
            </Button>
            <Button onClick={() => setSheet('list')}>
              <Icon name="list" />
              All exercises
            </Button>
          </div>
        </div>
      </footer>

      <GuideSheet
        exercise={sheet === 'guide' ? exercise : undefined}
        lowerSeconds={lowerSeconds}
        weight={dumbbellWeight}
        rest={
          rest
            ? rest.done
              ? 'Rest over'
              : `Rest ${formatClock(rest.remainingSeconds)}`
            : undefined
        }
        onClose={() => setSheet(undefined)}
      />
      <Sheet
        title={session.dayName}
        open={sheet === 'list'}
        onClose={() => setSheet(undefined)}
      >
        <SessionList
          session={session}
          sets={sets}
          currentIndex={index}
          exerciseById={exerciseById}
          onSelect={(next) => {
            setSheet(undefined)
            update((s, at) => goToExercise(s, next, at))
          }}
          onFinish={finish}
          onDiscard={discard}
        />
      </Sheet>
      <Sheet
        title={`Swap ${item.label.toLowerCase()}`}
        open={sheet === 'swap'}
        onClose={() => setSheet(undefined)}
      >
        <SwapList
          slot={item.slot}
          options={swapOptions(item, data.exercises, capabilities)}
          onPick={swap}
        />
      </Sheet>
    </div>
  )
}

/** Typed locally, saved on every change, so the cursor never jumps. */
function NoteField({
  initial,
  onChange,
}: {
  initial: string
  onChange: (value: string) => void
}) {
  const [value, setValue] = useState(initial)
  const [open, setOpen] = useState(initial !== '')

  if (!open) {
    return (
      <button
        type="button"
        className="text-accent min-h-11 self-start font-semibold"
        onClick={() => setOpen(true)}
      >
        + Add note
      </button>
    )
  }
  return (
    <input
      aria-label="Note for the next set"
      placeholder="Note for the next set"
      className={inputClass}
      maxLength={500}
      value={value}
      autoFocus={initial === ''}
      onChange={(event) => {
        setValue(event.target.value)
        onChange(event.target.value)
      }}
    />
  )
}
