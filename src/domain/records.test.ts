import { describe, expect, it } from 'vitest'
import { sampleData } from '../testing/fixtures.ts'
import { progressionHint } from './progression.ts'
import { findRecords, personalBests } from './records.ts'
import type { LoggedSet, WorkoutSession } from './schemas/workout.ts'
import { startSession } from './workout.ts'

const library = new Map(sampleData().exercises.map((e) => [e.id, e]))

const session = (id: string, day: number): WorkoutSession => {
  const now = `2026-03-0${day}T12:00:00.000Z`
  return {
    ...startSession({
      id,
      day: sampleData().plans[0].days[0],
      equipmentProfileId: 'home',
      now,
    }),
    status: 'completed',
    completedAt: now,
  }
}

let count = 0
function set(
  sessionId: string,
  weight: number | null,
  reps: number | null,
  {
    exerciseId = 'db-goblet-squat',
    unit = 'lb' as 'lb' | 'kg',
    seconds = null as number | null,
  } = {},
): LoggedSet {
  const now = '2026-03-01T12:00:00.000Z'
  return {
    id: `set-${++count}`,
    sessionId,
    slotId: 'a-squat',
    exerciseId,
    setNumber: 1,
    weight,
    unit,
    reps,
    durationSeconds: seconds,
    completedAt: now,
    createdAt: now,
    updatedAt: now,
  }
}

const sessions = [session('one', 1), session('two', 2), session('three', 3)]
const kinds = (records: ReturnType<typeof findRecords>, id: string) =>
  (records.get(id) ?? []).map((r) => r.kind).sort()

describe('personal records', () => {
  it('treats the first time as a baseline and then spots improvements', () => {
    const records = findRecords(
      sessions,
      [
        set('one', 20, 10),
        set('two', 20, 12), // more reps, so a better estimated 1RM too
        set('three', 30, 8), // heavier
        set('three', 30, 8),
      ],
      library,
    )
    expect(kinds(records, 'one')).toEqual([])
    expect(kinds(records, 'two')).toEqual(['orm', 'reps'])
    expect(kinds(records, 'three')).toEqual(['orm', 'weight'])
    // Two identical sets make one record
    expect(records.get('three')).toHaveLength(2)
  })

  it('ignores lighter work and unit conversion noise', () => {
    const records = findRecords(
      sessions,
      [set('one', 20, 12), set('two', 9.07, 12, { unit: 'kg' }), set('three', 15, 12)],
      library,
    )
    expect(records.size).toBe(0)
  })

  it('records longer holds, and bands only by reps at the same band', () => {
    const plank = { exerciseId: 'plank' }
    const band = { exerciseId: 'band-curl' }
    const records = findRecords(
      sessions,
      [
        set('one', null, null, { ...plank, seconds: 30 }),
        set('two', null, null, { ...plank, seconds: 40 }),
        set('one', 20, 10, band),
        set('two', 30, 8, band),
        set('three', 20, 12, band),
      ],
      library,
    )
    expect(kinds(records, 'two')).toEqual(['hold'])
    expect(kinds(records, 'three')).toEqual(['reps'])
  })

  it('lists lifetime bests', () => {
    const [bests] = personalBests([set('one', 20, 12), set('two', 30, 6)], library)
    expect(bests.heaviest?.weight).toBe(30)
    expect(bests.mostReps?.reps).toBe(12)
    expect(bests.sessions).toBe(2)
    // 30 × 6 (36 lb) beats 20 × 12 (28 lb)
    expect(bests.max?.set.weight).toBe(30)
  })
})

describe('progression hint', () => {
  const prescription = {
    sets: 3,
    reps: [8, 12] as [number, number],
    holdSeconds: 30,
    restSeconds: 90,
    lowerSeconds: 3,
  }
  const dumbbells = {
    kind: 'options' as const,
    bands: false,
    weights: [15, 20, 30].map((value) => ({ value, unit: 'lb' as const })),
  }
  const hint = (weight: number, reps: number[]) =>
    progressionHint({
      previous: reps.map((r) => set('one', weight, r)),
      prescription,
      exercise: { tracking: 'reps', requires: ['dumbbells'] },
      load: dumbbells,
      units: 'lb',
    })

  it('suggests the next step only after every set reaches the top', () => {
    expect(hint(20, [12, 12, 12])).toContain('30 lb')
    expect(hint(20, [12, 12, 10])).toContain('+1 rep')
    expect(hint(20, [12, 12])).toContain('+1 rep')
    expect(hint(20, [8, 7, 6])).toContain('Stay at this weight')
  })

  it('slows the tempo once the heaviest dumbbell is easy', () => {
    expect(hint(30, [12, 12, 12])).toContain('lower more slowly (4 s)')
  })

  it('says nothing without a last time', () => {
    expect(hint(20, [])).toBeNull()
  })
})
