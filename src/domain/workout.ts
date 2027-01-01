import { missingFor } from './equipment.ts'
import { fitWeight, type Load } from './load.ts'
import type { Capability } from './schemas/equipment.ts'
import type { Exercise } from './schemas/exercise.ts'
import type { PlanDay } from './schemas/plan.ts'
import type {
  LoggedSet,
  SessionExercise,
  SetDraft,
  WorkoutSession,
} from './schemas/workout.ts'
import { startTimer, extendTimer, timerState } from './timers.ts'
import { toUnit, type Weight, type WeightUnit } from './units.ts'

/** Time to get into position before a timed hold starts counting. */
export const HOLD_LEAD_SECONDS = 5

export interface ActiveWorkout {
  session: WorkoutSession
  sets: LoggedSet[]
  /** The sets from the last completed workout that did each exercise. */
  previous: Record<string, LoggedSet[]>
}

export function startSession({
  id,
  day,
  equipmentProfileId,
  now,
}: {
  id: string
  day: PlanDay
  equipmentProfileId: string
  now: string
}): WorkoutSession {
  const exercises = day.slots.flatMap((slot) =>
    slot.exerciseId
      ? [
          {
            slotId: slot.id,
            label: slot.label,
            slot: slot.slot,
            fallbackSlots: slot.fallbackSlots,
            exerciseId: slot.exerciseId,
            prescription: slot.prescription,
          },
        ]
      : [],
  )
  if (!exercises.length) throw new Error('This workout has no exercises.')
  return {
    id,
    planDayId: day.id,
    dayName: day.name,
    activeGymProfileId: equipmentProfileId,
    status: 'in_progress',
    startedAt: now,
    completedAt: null,
    exercises,
    currentIndex: 0,
    rest: null,
    hold: null,
    drafts: {},
    createdAt: now,
    updatedAt: now,
  }
}

/** Every state change goes through here: finished workouts never change. */
function change(
  session: WorkoutSession,
  changes: Partial<WorkoutSession>,
  now: string,
): WorkoutSession {
  if (session.status !== 'in_progress') throw new Error('This workout is already over.')
  return { ...session, ...changes, updatedAt: now }
}

function findExercise(session: WorkoutSession, slotId: string): SessionExercise {
  const exercise = session.exercises.find((e) => e.slotId === slotId)
  if (!exercise) throw new Error('That exercise is not part of this workout.')
  return exercise
}

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([k]) => k !== key))
}

export function setsInSlot(sets: LoggedSet[], slotId: string): LoggedSet[] {
  return sets
    .filter((set) => set.slotId === slotId)
    .sort((a, b) => a.setNumber - b.setNumber)
}

export function isSlotDone(exercise: SessionExercise, sets: LoggedSet[]): boolean {
  return setsInSlot(sets, exercise.slotId).length >= exercise.prescription.sets
}

/** The first exercise with sets left, searching forward from `from` and wrapping. */
export function nextUnfinished(
  session: WorkoutSession,
  sets: LoggedSet[],
  from = 0,
): number | null {
  const count = session.exercises.length
  for (let offset = 0; offset < count; offset++) {
    const index = (from + offset) % count
    if (!isSlotDone(session.exercises[index], sets)) return index
  }
  return null
}

export function goToExercise(
  session: WorkoutSession,
  index: number,
  now: string,
): WorkoutSession {
  const currentIndex = Math.min(Math.max(0, index), session.exercises.length - 1)
  return change(session, { currentIndex }, now)
}

export function updateDraft(
  session: WorkoutSession,
  slotId: string,
  draft: SetDraft,
  now: string,
): WorkoutSession {
  findExercise(session, slotId)
  const drafts = {
    ...session.drafts,
    [slotId]: { ...session.drafts[slotId], ...draft },
  }
  return change(session, { drafts }, now)
}

export interface SetEntry {
  id: string
  slotId: string
  /** What the screen showed. A stored draft, saved but maybe not drawn yet, wins. */
  weight: Weight | null
  /** Recorded when there is no weight. */
  unit: WeightUnit
  reps: number | null
  durationSeconds: number | null
  notes?: string
  now: string
}

/** For a timed set: the time held if a hold is running, else the chosen target. */
function heldSeconds(
  session: WorkoutSession,
  slotId: string,
  shown: number,
  now: string,
): number {
  if (session.hold?.slotId === slotId) {
    const state = timerState(session.hold, Date.parse(now))
    // A finished timer counts in full; stopping early counts the time held
    if (state.waitingSeconds === 0) {
      return state.done ? state.totalSeconds : Math.max(1, state.elapsedSeconds)
    }
  }
  return session.drafts[slotId]?.seconds ?? shown
}

/**
 * Records a set, starts the rest timer and moves on once the planned sets are done.
 */
export function logSet(
  session: WorkoutSession,
  sets: LoggedSet[],
  entry: SetEntry,
): { session: WorkoutSession; set: LoggedSet } {
  const exercise = findExercise(session, entry.slotId)
  const draft = session.drafts[entry.slotId] ?? {}
  // A tap on − or + just before logging may not be on screen yet, but it is stored
  const weight = draft.weight !== undefined ? draft.weight : entry.weight
  const timed = entry.durationSeconds !== null
  const notes = (draft.notes ?? entry.notes)?.trim()
  const set: LoggedSet = {
    id: entry.id,
    sessionId: session.id,
    slotId: entry.slotId,
    exerciseId: exercise.exerciseId,
    setNumber: setsInSlot(sets, entry.slotId).length + 1,
    weight: weight?.value ?? null,
    unit: weight?.unit ?? entry.unit,
    reps: timed ? null : (draft.reps ?? entry.reps),
    durationSeconds: timed
      ? heldSeconds(session, entry.slotId, entry.durationSeconds!, entry.now)
      : null,
    completedAt: entry.now,
    ...(notes ? { notes } : {}),
    createdAt: entry.now,
    updatedAt: entry.now,
  }
  const all = [...sets, set]
  const index = session.exercises.indexOf(exercise)
  const { restSeconds } = exercise.prescription
  const moreToDo = nextUnfinished(session, all) !== null
  // A chosen hold time carries over to the next set; everything else starts afresh
  const { seconds } = draft
  const drafts = without(session.drafts, entry.slotId)
  return {
    set,
    session: change(
      session,
      {
        currentIndex: isSlotDone(exercise, all)
          ? (nextUnfinished(session, all, index + 1) ?? index)
          : index,
        rest: moreToDo && restSeconds ? startTimer(restSeconds, entry.now) : null,
        hold: null,
        drafts: seconds ? { ...drafts, [entry.slotId]: { seconds } } : drafts,
      },
      entry.now,
    ),
  }
}

/** Removes a set logged by mistake and renumbers the ones after it. */
export function removeSet(
  session: WorkoutSession,
  sets: LoggedSet[],
  setId: string,
  now: string,
): { session: WorkoutSession; renumbered: LoggedSet[] } {
  const removed = sets.find((set) => set.id === setId)
  const next = change(session, { rest: null }, now)
  if (!removed) return { session: next, renumbered: [] }
  const renumbered = setsInSlot(sets, removed.slotId)
    .filter((set) => set.setNumber > removed.setNumber)
    .map((set) => ({ ...set, setNumber: set.setNumber - 1, updatedAt: now }))
  return { session: next, renumbered }
}

export function swapExercise(
  session: WorkoutSession,
  slotId: string,
  exerciseId: string,
  now: string,
): WorkoutSession {
  findExercise(session, slotId)
  return change(
    session,
    {
      exercises: session.exercises.map((e) =>
        e.slotId === slotId ? { ...e, exerciseId } : e,
      ),
      drafts: without(session.drafts, slotId),
      hold: session.hold?.slotId === slotId ? null : session.hold,
    },
    now,
  )
}

/** Exercises that fit the same movement and the equipment, closest match first. */
export function swapOptions(
  current: SessionExercise,
  library: Exercise[],
  capabilities: ReadonlySet<Capability>,
): Exercise[] {
  const slots = [current.slot, ...current.fallbackSlots]
  return library
    .filter(
      (e) =>
        e.id !== current.exerciseId &&
        e.reviewed &&
        slots.includes(e.slot) &&
        missingFor(e, capabilities).length === 0,
    )
    .sort(
      (a, b) =>
        slots.indexOf(a.slot) - slots.indexOf(b.slot) || a.name.localeCompare(b.name),
    )
}

export function adjustRest(
  session: WorkoutSession,
  seconds: number,
  now: string,
): WorkoutSession {
  const rest = session.rest && extendTimer(session.rest, seconds, now)
  return change(session, { rest }, now)
}

export function skipRest(session: WorkoutSession, now: string): WorkoutSession {
  return change(session, { rest: null }, now)
}

export function startHold(
  session: WorkoutSession,
  slotId: string,
  seconds: number,
  now: string,
): WorkoutSession {
  findExercise(session, slotId)
  const hold = { slotId, ...startTimer(seconds, now, HOLD_LEAD_SECONDS) }
  return change(session, { hold, rest: null }, now)
}

export function cancelHold(session: WorkoutSession, now: string): WorkoutSession {
  return change(session, { hold: null }, now)
}

export function finishSession(
  session: WorkoutSession,
  sets: LoggedSet[],
  now: string,
): WorkoutSession {
  if (!sets.length) throw new Error('Log at least one set, or discard the workout.')
  return change(
    session,
    { status: 'completed', completedAt: now, rest: null, hold: null, drafts: {} },
    now,
  )
}

export function discardSession(session: WorkoutSession, now: string): WorkoutSession {
  return change(
    session,
    { status: 'discarded', completedAt: now, rest: null, hold: null, drafts: {} },
    now,
  )
}

/** The rotation moves to the day after the one just done, on any weekday. */
export function advanceQueue(
  days: { id: string }[],
  completedDayId: string,
  currentIndex: number,
): number {
  const done = days.findIndex((day) => day.id === completedDayId)
  return done < 0 ? currentIndex : (done + 1) % days.length
}

/**
 * What the steppers show for the next set: the user's draft, else the previous set
 * this workout, else the same set last time, else the lightest start.
 */
export function nextEntry(
  exercise: SessionExercise,
  sets: LoggedSet[],
  previous: LoggedSet[],
  draft: SetDraft | undefined,
  load: Load,
) {
  const logged = setsInSlot(sets, exercise.slotId)
  const last =
    logged.findLast((set) => set.exerciseId === exercise.exerciseId) ??
    previous[Math.min(logged.length, previous.length - 1)]
  const lastWeight =
    last && last.weight !== null ? { value: last.weight, unit: last.unit } : null
  const { reps, holdSeconds } = exercise.prescription
  return {
    weight:
      load.kind !== 'none' && draft?.weight !== undefined
        ? draft.weight
        : fitWeight(load, lastWeight),
    reps: draft?.reps ?? last?.reps ?? reps[0],
    // A hold stopped early shouldn't lower the next target
    seconds: draft?.seconds ?? Math.max(last?.durationSeconds ?? 0, holdSeconds),
  }
}

/** Weight × reps for one dumbbell, counting both sides. */
export function setVolume(
  set: LoggedSet,
  exercise: Exercise | undefined,
  units: WeightUnit,
): number {
  // Band ratings are peak stretch (or help, for pull-ups), not weight lifted
  if (set.weight === null || set.reps === null || exercise?.requires.includes('bands'))
    return 0
  const sides = exercise?.perSide ? 2 : 1
  return toUnit({ value: set.weight, unit: set.unit }, units) * set.reps * sides
}

export function summarize(
  session: WorkoutSession,
  sets: LoggedSet[],
  library: Map<string, Exercise>,
  units: WeightUnit,
  now: string,
) {
  const volume = sets.reduce(
    (total, set) => total + setVolume(set, library.get(set.exerciseId), units),
    0,
  )
  return {
    dayName: session.dayName,
    durationSeconds: Math.round(
      (Date.parse(session.completedAt ?? now) - Date.parse(session.startedAt)) / 1000,
    ),
    setsDone: sets.length,
    setsPlanned: session.exercises.reduce((n, e) => n + e.prescription.sets, 0),
    volume: Math.round(volume),
    units,
  }
}

export type WorkoutSummary = ReturnType<typeof summarize>
