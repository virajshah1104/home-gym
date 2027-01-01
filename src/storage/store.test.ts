import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, expect, it } from 'vitest'
import type { ChangeSet, StoredData } from '../domain/changes.ts'
import { parseBackup } from '../domain/backup.ts'
import { startSession, updateDraft } from '../domain/workout.ts'
import { NOW, sampleData, sampleProfile } from '../testing/fixtures.ts'
import { openStore, type Store } from './store.ts'

const day = sampleData().plans[0].days[0]
const workout = (id: string) =>
  startSession({ id, day, equipmentProfileId: 'home', now: NOW })
const squatSet = (id: string) => ({
  id,
  slotId: 'a-squat',
  weight: { value: 20, unit: 'lb' as const },
  unit: 'lb' as const,
  reps: 10,
  durationSeconds: null,
  now: NOW,
})

/** The next value `watch` delivers. */
function snapshot(store: Store) {
  return new Promise<StoredData>((resolve, reject) => {
    const stop = store.watch((data) => {
      queueMicrotask(() => stop())
      resolve(data)
    }, reject)
  })
}

let count = 0
const stores: Store[] = []

async function freshStore(name = `test-${++count}`) {
  const store = await openStore(name)
  stores.push(store)
  return store
}

afterEach(() => stores.splice(0).forEach((store) => store.close()))

const addBar: ChangeSet = {
  summary: 'Add a pull-up bar',
  appliedAt: NOW,
  writes: [
    {
      table: 'equipment',
      before: null,
      after: {
        id: 'bar',
        profileId: 'home',
        kind: 'pull_up_bar',
        name: 'Door pull-up bar',
        createdAt: NOW,
        updatedAt: NOW,
      },
    },
  ],
}

it('seeds once, so removed preset items stay removed', async () => {
  const first = await freshStore('seed')
  expect((await first.equipmentProfiles.list()).map((p) => p.id).sort()).toEqual([
    'home',
    'public-gym',
  ])
  expect((await first.exercises.list()).length).toBeGreaterThan(40)
  await first.equipment.remove('home-mat')

  const second = await freshStore('seed')
  expect(await second.equipment.get('home-mat')).toBeUndefined()
})

it('refuses to save invalid records', async () => {
  const store = await freshStore()
  const item = (await store.equipment.get('home-mat'))!
  await expect(store.equipment.save({ ...item, name: '' })).rejects.toThrow()
})

it('applies a change and undoes it', async () => {
  const store = await freshStore()
  await store.applyChange(addBar)
  expect(await store.equipment.get('bar')).toBeDefined()
  await store.undoLastChange()
  expect(await store.equipment.get('bar')).toBeUndefined()
})

it('will not undo over a later edit', async () => {
  const store = await freshStore()
  await store.applyChange(addBar)
  const bar = (await store.equipment.get('bar'))!
  await store.equipment.save({ ...bar, updatedAt: '2026-03-02T00:00:00.000Z' })
  await expect(store.undoLastChange()).rejects.toThrow(/edited since/)
  expect(await store.equipment.get('bar')).toBeDefined()
})

it('round-trips a backup, replacing current data', async () => {
  const source = await freshStore()
  await source.profile.save(sampleProfile)
  await source.equipment.remove('home-mat')
  await source.startWorkout(workout('done'))
  await source.logSet('done', squatSet('set-1'))
  await source.finishWorkout('done', NOW)
  await source.startWorkout(workout('open'))
  await source.logSet('open', squatSet('set-2'))
  const text = JSON.stringify(await source.exportBackup(NOW))

  const target = await freshStore()
  await target.applyChange(addBar)
  const parsed = parseBackup(text)
  if (!parsed.ok) throw new Error(parsed.error)
  await target.restore(parsed.backup.data)

  expect(await target.profile.get('user')).toEqual(sampleProfile)
  expect(await target.equipment.get('home-mat')).toBeUndefined()
  expect(await target.equipment.get('bar')).toBeUndefined()
  expect(await target.sessions.list()).toEqual(await source.sessions.list())
  expect(await target.sets.list()).toEqual(await source.sets.list())
  expect((await snapshot(target)).workout?.previous['db-goblet-squat']).toHaveLength(1)
})

it('still imports version 1 backups, which have no workouts', async () => {
  const source = await freshStore()
  const backup = await source.exportBackup(NOW)
  const { sessions, sets, ...data } = backup.data
  const parsed = parseBackup(JSON.stringify({ ...backup, version: 1, data }))
  expect(sessions).toEqual([])
  expect(sets).toEqual([])
  expect(parsed.ok && parsed.backup.data.sessions).toEqual([])
})

it('keeps an unfinished workout when the app is closed and reopened', async () => {
  const first = await freshStore('resume')
  await first.startWorkout(workout('s1'))
  await first.logSet('s1', squatSet('set-1'))
  await first.updateWorkout('s1', (s) => updateDraft(s, 'a-squat', { reps: 9 }, NOW))
  first.close()

  const second = await freshStore('resume')
  const { workout: resumed } = await snapshot(second)
  expect(resumed?.sets).toHaveLength(1)
  expect(resumed?.session.drafts['a-squat']).toEqual({ reps: 9 })
  expect(resumed?.session.rest).not.toBeNull()
  await expect(second.startWorkout(workout('s2'))).rejects.toThrow(/in progress/)
})

it('advances the rotation when a workout is finished, not when discarded', async () => {
  const store = await freshStore()
  await store.startWorkout(workout('a'))
  await store.discardWorkout('a', NOW)
  expect((await store.settings.get('app'))?.nextDayIndex).toBe(0)

  await store.startWorkout(workout('b'))
  await store.logSet('b', squatSet('set-1'))
  await store.finishWorkout('b', NOW)
  expect((await store.settings.get('app'))?.nextDayIndex).toBe(1)
  const after = await snapshot(store)
  expect(after.workout).toBeNull()
  // Discarded workouts don't count towards the stats
  expect(after.history).toMatchObject({
    sessions: [{ id: 'b' }],
    sets: [{ id: 'set-1' }],
  })
})

it('records a stepper tap made just before LOG SET, before the screen redraws', async () => {
  const store = await freshStore()
  await store.startWorkout(workout('fast'))
  // Not awaited: the screen still shows 10 reps and 20 lb when LOG SET is tapped
  const tapped = store.updateWorkout('fast', (s) =>
    updateDraft(s, 'a-squat', { reps: 11, weight: { value: 30, unit: 'lb' } }, NOW),
  )
  const logged = store.logSet('fast', squatSet('set-1'))
  await Promise.all([tapped, logged])
  expect(await store.sets.get('set-1')).toMatchObject({ reps: 11, weight: 30 })
})

it('upgrades a Phase 2 database and keeps workouts', async () => {
  const old = new Dexie('upgrade-v2')
  old.version(1).stores({
    profile: 'id',
    settings: 'id',
    equipmentProfiles: 'id',
    equipment: 'id',
    exercises: 'id',
    plans: 'id',
    lastChange: 'id',
  })
  old.version(2).stores({ sessions: 'id, status', sets: 'id, sessionId, exerciseId' })
  const session = { ...workout('kept'), status: 'completed' as const, completedAt: NOW }
  await old.table('profile').put(sampleProfile)
  await old.table('sessions').put(session)
  old.close()

  const store = await freshStore('upgrade-v2')
  expect(await store.sessions.list()).toEqual([session])
  expect(await store.profile.get('user')).toEqual(sampleProfile)
  expect(await store.bodyWeights.list()).toEqual([])
})

const weighIn = (date: string, value: number) => ({
  id: `bw-${date}`,
  date,
  weight: { value, unit: 'kg' as const },
  createdAt: NOW,
  updatedAt: NOW,
})

it('merges a backup from another device without losing what is here', async () => {
  const phone = await freshStore()
  await phone.profile.save(sampleProfile)
  await phone.startWorkout(workout('on-phone'))
  await phone.logSet('on-phone', squatSet('set-1'))
  await phone.finishWorkout('on-phone', NOW)
  await phone.bodyWeights.save(weighIn('2026-03-01', 70))
  await phone.nutrition.save({
    id: 'nutrition',
    targets: { calories: 2200, protein: 110, carbs: 280, fat: 65 },
    createdAt: NOW,
    updatedAt: NOW,
  })

  const laptop = await freshStore()
  await laptop.profile.save(sampleProfile)
  await laptop.startWorkout(workout('on-laptop'))
  await laptop.logSet('on-laptop', squatSet('set-2'))
  await laptop.bodyWeights.save(weighIn('2026-02-20', 71))

  const text = JSON.stringify(await phone.exportBackup(NOW))
  const parsed = parseBackup(text)
  if (!parsed.ok) throw new Error(parsed.error)
  const report = await laptop.merge(parsed.backup.data)

  expect(report).toMatchObject({ workoutsAdded: 1, skippedUnfinished: false })
  expect((await laptop.sessions.list()).map((s) => s.id).sort()).toEqual([
    'on-laptop',
    'on-phone',
  ])
  expect(await laptop.sets.list()).toHaveLength(2)
  expect((await laptop.bodyWeights.list()).map((w) => w.date).sort()).toEqual([
    '2026-02-20',
    '2026-03-01',
  ])
  expect((await laptop.nutrition.get('nutrition'))?.targets?.calories).toBe(2200)
  // The phone trained last, so its place in the A/B/C rotation wins
  expect((await laptop.settings.get('app'))?.nextDayIndex).toBe(1)
})

it('upgrades a Phase 1 database without losing data', async () => {
  const old = new Dexie('upgrade')
  old.version(1).stores({
    profile: 'id',
    settings: 'id',
    equipmentProfiles: 'id',
    equipment: 'id',
    exercises: 'id',
    plans: 'id',
    lastChange: 'id',
  })
  await old.table('profile').put(sampleProfile)
  old.close()

  const store = await freshStore('upgrade')
  expect(await store.profile.get('user')).toEqual(sampleProfile)
  expect(await store.sessions.list()).toEqual([])
})
