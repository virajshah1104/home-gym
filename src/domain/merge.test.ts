import { describe, expect, it } from 'vitest'
import { NOW, sampleData } from '../testing/fixtures.ts'
import { mergeData } from './merge.ts'
import type { BackupData } from './schemas/backup.ts'
import type { LoggedSet } from './schemas/workout.ts'
import { startSession } from './workout.ts'

const LATER = '2026-03-02T12:00:00.000Z'
const LATEST = '2026-03-03T12:00:00.000Z'

const device = (): BackupData => ({
  ...sampleData(),
  sessions: [],
  sets: [],
  bodyWeights: [],
  mealPlans: [],
  foodLogs: [],
  nutrition: null,
})

const session = (id: string, updatedAt: string, status = 'completed' as const) => ({
  ...startSession({
    id,
    day: sampleData().plans[0].days[0],
    equipmentProfileId: 'home',
    now: NOW,
  }),
  status,
  updatedAt,
})

const set = (id: string, sessionId: string): LoggedSet => ({
  id,
  sessionId,
  slotId: 'a-squat',
  exerciseId: 'db-goblet-squat',
  setNumber: 1,
  weight: 20,
  unit: 'lb',
  reps: 10,
  durationSeconds: null,
  completedAt: NOW,
  createdAt: NOW,
  updatedAt: NOW,
})

describe('mergeData', () => {
  it('prefers an edited preset over an untouched copy seeded later', () => {
    const phone = device()
    const mat = phone.equipment.findIndex((item) => item.id === 'home-mat')
    phone.equipment[mat] = {
      ...phone.equipment[mat],
      name: 'Thick mat',
      updatedAt: LATER,
    }
    const laptop = device()
    laptop.equipment = laptop.equipment.map((item) => ({
      ...item,
      createdAt: LATEST,
      updatedAt: LATEST,
    }))

    const { data } = mergeData(laptop, phone)
    expect(data.equipment.find((item) => item.id === 'home-mat')?.name).toBe('Thick mat')
    expect(data.equipment).toHaveLength(laptop.equipment.length)
  })

  it('keeps the real profile when merged into a fresh install', () => {
    const phone = {
      ...device(),
      sessions: [session('s', NOW)],
      profile: { ...sampleData().profile!, displayName: 'Phone' },
    }
    const laptop = device()
    laptop.profile = {
      ...laptop.profile!,
      displayName: 'Fresh laptop',
      createdAt: LATEST,
      updatedAt: LATEST,
    }
    expect(mergeData(laptop, phone).data.profile?.displayName).toBe('Phone')
    // The other way round, the fresh copy doesn't replace it either
    expect(mergeData(phone, laptop).data.profile?.displayName).toBe('Phone')
  })

  it('takes a workout and its sets from whichever copy is newer', () => {
    const local = {
      ...device(),
      sessions: [session('s', NOW)],
      sets: [set('a', 's'), set('removed', 's')],
    }
    const incoming = {
      ...device(),
      sessions: [session('s', LATER)],
      sets: [set('a', 's')],
    }
    // The removed set doesn't come back
    expect(mergeData(local, incoming).data.sets.map((s) => s.id)).toEqual(['a'])
    // An older copy changes nothing
    expect(mergeData(incoming, local).data.sets.map((s) => s.id)).toEqual(['a'])
    expect(mergeData(incoming, local).report.workoutsUpdated).toBe(0)
  })

  it('keeps this device’s unfinished workout', () => {
    const local = {
      ...device(),
      sessions: [session('mine', NOW, 'in_progress' as never)],
    }
    const incoming = {
      ...device(),
      sessions: [session('theirs', LATER, 'in_progress' as never)],
      sets: [set('x', 'theirs')],
    }
    const { data, report } = mergeData(local, incoming)
    expect(data.sessions.map((s) => s.id)).toEqual(['mine'])
    expect(data.sets).toEqual([])
    expect(report.skippedUnfinished).toBe(true)
  })

  it('adds and updates by ID, and never deletes', () => {
    const entry = (date: string, value: number, updatedAt: string) => ({
      id: `bw-${date}`,
      date,
      weight: { value, unit: 'kg' as const },
      createdAt: updatedAt,
      updatedAt,
    })
    const local = {
      ...device(),
      bodyWeights: [entry('2026-03-01', 70, NOW), entry('2026-03-02', 69, NOW)],
    }
    const incoming = { ...device(), bodyWeights: [entry('2026-03-01', 71, LATER)] }
    const { data, report } = mergeData(local, incoming)
    expect(data.bodyWeights.map((w) => w.weight.value)).toEqual([71, 69])
    expect(report).toMatchObject({ added: 0, updated: 1 })
  })
})
