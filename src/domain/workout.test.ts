import { describe, expect, it } from 'vitest'
import { homePreset } from '../data/equipmentPresets.ts'
import { builtinExercises } from '../data/exercises.ts'
import { beginnerAbc } from '../data/planTemplates.ts'
import { NOW, sampleData } from '../testing/fixtures.ts'
import { loadFor, stepWeight } from './load.ts'
import type { LoggedSet, WorkoutSession } from './schemas/workout.ts'
import {
  advanceQueue,
  discardSession,
  finishSession,
  logSet,
  nextEntry,
  removeSet,
  startHold,
  startSession,
  summarize,
  swapExercise,
  swapOptions,
  updateDraft,
  type SetEntry,
} from './workout.ts'

const plan = sampleData().plans[0]
const items = homePreset(NOW).items
const library = new Map(builtinExercises.map((e) => [e.id, e]))

const start = () =>
  startSession({ id: 's1', day: plan.days[0], equipmentProfileId: 'home', now: NOW })

const entry = (slotId: string, n: number, changes: Partial<SetEntry> = {}) => ({
  id: `${slotId}-${n}`,
  slotId,
  weight: { value: 20, unit: 'lb' as const },
  unit: 'lb' as const,
  reps: 10,
  durationSeconds: null,
  now: '2026-03-01T12:01:00.000Z',
  ...changes,
})

function logAll(session: WorkoutSession, sets: LoggedSet[], slotId: string, n: number) {
  for (let i = 0; i < n; i++) {
    const result = logSet(session, sets, entry(slotId, sets.length + i))
    session = result.session
    sets = [...sets, result.set]
  }
  return { session, sets }
}

describe('session transitions', () => {
  it('copies the plan day into an in-progress session', () => {
    const session = start()
    expect(session.status).toBe('in_progress')
    expect(session.exercises.map((e) => e.slotId)).toEqual(
      plan.days[0].slots.map((s) => s.id),
    )
  })

  it('numbers sets, starts rest and moves on after the planned sets', () => {
    const first = logSet(start(), [], entry('a-squat', 1))
    expect(first.set.setNumber).toBe(1)
    expect(first.session.currentIndex).toBe(0)
    expect(first.session.rest).toEqual({
      startedAt: '2026-03-01T12:01:00.000Z',
      endsAt: '2026-03-01T12:02:30.000Z',
    })

    const squats = logAll(start(), [], 'a-squat', 3)
    expect(squats.sets.map((s) => s.setNumber)).toEqual([1, 2, 3])
    expect(squats.session.currentIndex).toBe(1)
  })

  it('does not rest after the very last set', () => {
    let state = { session: start(), sets: [] as LoggedSet[] }
    for (const e of state.session.exercises) {
      state = logAll(state.session, state.sets, e.slotId, e.prescription.sets)
    }
    expect(state.session.rest).toBeNull()
  })

  it('only finishes a workout with sets, and never changes a finished one', () => {
    expect(() => finishSession(start(), [], NOW)).toThrow(/at least one set/)
    const { session, sets } = logAll(start(), [], 'a-squat', 1)
    const done = finishSession(session, sets, NOW)
    expect(done).toMatchObject({ status: 'completed', completedAt: NOW, rest: null })
    expect(() => logSet(done, sets, entry('a-squat', 2))).toThrow(/already over/)
    expect(() => discardSession(done, NOW)).toThrow(/already over/)
    expect(discardSession(start(), NOW).status).toBe('discarded')
  })

  it('keeps logged sets through a swap and renumbers after a removal', () => {
    const { session, sets } = logAll(start(), [], 'a-squat', 2)
    const swapped = swapExercise(session, 'a-squat', 'band-squat', NOW)
    const next = logSet(swapped, sets, entry('a-squat', 3))
    expect(next.set).toMatchObject({ exerciseId: 'band-squat', setNumber: 3 })

    const { renumbered } = removeSet(session, sets, sets[0].id, NOW)
    expect(renumbered).toMatchObject([{ id: sets[1].id, setNumber: 1 }])
  })

  it('records the time actually held, even just after the timer starts', () => {
    const held = startHold(start(), 'a-core', 30, '2026-03-01T12:00:00.000Z')
    const shown = { reps: null, durationSeconds: 30 }
    const at = (now: string) =>
      logSet(held, [], entry('a-core', 1, { ...shown, now })).set.durationSeconds
    // 5 s to get ready, then 12 s held
    expect(at('2026-03-01T12:00:17.000Z')).toBe(12)
    expect(at('2026-03-01T12:01:00.000Z')).toBe(30)
  })

  it('offers only same-movement swaps the equipment allows', () => {
    const press = start().exercises[1]
    const options = swapOptions(
      press,
      builtinExercises,
      new Set(['dumbbells', 'bench']),
    ).map((e) => e.id)
    expect(options).toContain('db-floor-press')
    expect(options).toContain('push-up')
    expect(options).not.toContain('barbell-bench-press')
    expect(options).not.toContain(press.exerciseId)
  })
})

it('advances the queue A → B → C → A from the day just done', () => {
  const days = beginnerAbc.days
  expect(advanceQueue(days, 'a', 0)).toBe(1)
  expect(advanceQueue(days, 'b', 1)).toBe(2)
  expect(advanceQueue(days, 'c', 2)).toBe(0)
  // Doing a different day than suggested moves on from that day
  expect(advanceQueue(days, 'c', 0)).toBe(0)
})

describe('weights', () => {
  const load = loadFor(library.get('db-goblet-squat')!, items, 'lb')

  it('steps through the owned dumbbells only', () => {
    const lb = (value: number) => ({ value, unit: 'lb' as const })
    expect(load).toMatchObject({ weights: [lb(15), lb(20), lb(30)] })
    expect(stepWeight(load, lb(20), 1)).toEqual(lb(30))
    expect(stepWeight(load, lb(30), 1)).toEqual(lb(30))
    expect(stepWeight(load, lb(20), -1)).toEqual(lb(15))
  })

  it('offers band combinations, and plate steps for a barbell', () => {
    const bands = loadFor(library.get('band-squat')!, items, 'lb')
    expect(bands.kind === 'options' && bands.weights.map((w) => w.value)).toEqual([
      10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150,
    ])
    const bar = loadFor(library.get('barbell-back-squat')!, items, 'kg')
    expect(stepWeight(bar, null, 1)).toEqual({ value: 2.5, unit: 'kg' })
    expect(stepWeight(bar, { value: 2.5, unit: 'kg' }, -1)).toBeNull()
  })

  it('suggests the draft, then this workout, then last time', () => {
    const squat = start().exercises[0]
    const previous = [
      logSet(start(), [], entry('a-squat', 1, { reps: 12 })).set,
      logSet(start(), [], entry('a-squat', 2, { reps: 11 })).set,
    ]
    const suggest = (sets: LoggedSet[], draft = {}) =>
      nextEntry(squat, sets, previous, draft, load)

    expect(nextEntry(squat, [], [], undefined, load)).toMatchObject({
      weight: { value: 15, unit: 'lb' },
      reps: 8,
    })
    expect(suggest([])).toMatchObject({ weight: { value: 20 }, reps: 12 })
    const today = logSet(
      start(),
      [],
      entry('a-squat', 1, { weight: { value: 30, unit: 'lb' }, reps: 8 }),
    ).set
    expect(suggest([today])).toMatchObject({ weight: { value: 30 }, reps: 8 })
    expect(suggest([today], { reps: 9 })).toMatchObject({ reps: 9 })
  })

  it('keeps the hold target after stopping early, or the one chosen', () => {
    const core = start().exercises[3]
    const none = { kind: 'none' as const }
    const short = entry('a-core', 1, { reps: null, durationSeconds: 9 })
    const stopped = logSet(start(), [], short)
    expect(nextEntry(core, [stopped.set], [], undefined, none).seconds).toBe(30)

    const chosen = logSet(updateDraft(start(), 'a-core', { seconds: 20 }, NOW), [], short)
    expect(chosen.session.drafts['a-core']).toEqual({ seconds: 20 })
  })
})

it('summarizes duration, sets and volume, leaving bands out', () => {
  const squats = logAll(start(), [], 'a-squat', 2)
  const banded = swapExercise(squats.session, 'a-squat', 'band-squat', NOW)
  const third = logSet(banded, squats.sets, entry('a-squat', 3))
  const summary = summarize(
    third.session,
    [...squats.sets, third.set],
    library,
    'lb',
    '2026-03-01T12:30:00.000Z',
  )
  expect(summary).toMatchObject({ durationSeconds: 1800, setsDone: 3, volume: 400 })
})
