import { expect, it } from 'vitest'
import { sampleData } from '../testing/fixtures.ts'
import { estimateMinutes, muscleGroupsFor, setCount, weeklyStats } from './stats.ts'
import type { WorkoutSession } from './schemas/workout.ts'

const data = sampleData()
const library = new Map(data.exercises.map((e) => [e.id, e]))
const dayA = data.plans[0].days[0].slots

it('estimates a workout from its sets, tempo and rest', () => {
  expect(setCount(dayA)).toBe(12)
  const minutes = estimateMinutes(dayA, library)
  expect(minutes).toBeGreaterThanOrEqual(25)
  expect(minutes).toBeLessThanOrEqual(45)
  expect(muscleGroupsFor(dayA, library)).toContain('Legs')
})

it('counts this week and the weeks in a row, starting on Monday', () => {
  const on = (day: number) =>
    ({ startedAt: new Date(2026, 2, day, 18).toISOString() }) as WorkoutSession
  // 2026-03-02 is a Monday
  const sessions = [on(10), on(9), on(8), on(3)]
  expect(weeklyStats(sessions, new Date(2026, 2, 11))).toEqual({
    thisWeek: 2,
    streak: 2,
  })
  // Nothing yet this week doesn't break the streak
  expect(weeklyStats(sessions, new Date(2026, 2, 17))).toEqual({
    thisWeek: 0,
    streak: 2,
  })
  expect(weeklyStats(sessions, new Date(2026, 2, 24))).toEqual({
    thisWeek: 0,
    streak: 0,
  })
})
