import { expect, it } from 'vitest'
import { workoutsToBackUp } from './backupReminder.ts'

const now = new Date('2027-01-20T12:00:00.000Z')
const on = (...days: string[]) =>
  days.map((day) => ({ startedAt: `2027-01-${day}T18:00:00.000Z` }))

it('asks after a few workouts, then when a backup gets old', () => {
  expect(workoutsToBackUp(on('02', '04'), '', '', now)).toBe(0)
  expect(workoutsToBackUp(on('02', '04', '06'), '', '', now)).toBe(3)

  const old = '2027-01-03T12:00:00.000Z'
  expect(workoutsToBackUp(on('02', '04', '06'), old, '', now)).toBe(2)
  // A recent backup, or nothing new since an old one, needs no reminder
  expect(workoutsToBackUp(on('19'), '2027-01-10T12:00:00.000Z', '', now)).toBe(0)
  expect(workoutsToBackUp(on('02'), old, '', now)).toBe(0)
})

it('stays quiet for a few days after "Later"', () => {
  const sessions = on('02', '04', '06')
  expect(workoutsToBackUp(sessions, '', '2027-01-18T12:00:00.000Z', now)).toBe(0)
  expect(workoutsToBackUp(sessions, '', '2027-01-16T12:00:00.000Z', now)).toBe(3)
})
