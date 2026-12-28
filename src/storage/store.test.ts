import 'fake-indexeddb/auto'
import { afterEach, expect, it } from 'vitest'
import type { ChangeSet } from '../domain/changes.ts'
import { parseBackup } from '../domain/backup.ts'
import { NOW, sampleProfile } from '../testing/fixtures.ts'
import { openStore, type Store } from './store.ts'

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
  const text = JSON.stringify(await source.exportBackup(NOW))

  const target = await freshStore()
  await target.applyChange(addBar)
  const parsed = parseBackup(text)
  if (!parsed.ok) throw new Error(parsed.error)
  await target.restore(parsed.backup.data)

  expect(await target.profile.get('user')).toEqual(sampleProfile)
  expect(await target.equipment.get('home-mat')).toBeUndefined()
  expect(await target.equipment.get('bar')).toBeUndefined()
})
