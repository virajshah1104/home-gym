import { liveQuery, type Table } from 'dexie'
import type { z } from 'zod'
import type { ChangeSet, StoredData, Write } from '../domain/changes.ts'
import {
  appDataSchema,
  appSettingsSchema,
  type AppData,
  type AppSettings,
  type Backup,
} from '../domain/schemas/backup.ts'
import {
  equipmentItemSchema,
  equipmentProfileSchema,
  type EquipmentItem,
  type EquipmentProfile,
} from '../domain/schemas/equipment.ts'
import { exerciseSchema, type Exercise } from '../domain/schemas/exercise.ts'
import { planSchema, type Plan } from '../domain/schemas/plan.ts'
import { userProfileSchema, type UserProfile } from '../domain/schemas/profile.ts'
import { HomeGymDb } from './db.ts'
import { seedDatabase } from './seed.ts'

export interface Repository<T> {
  get(id: string): Promise<T | undefined>
  list(): Promise<T[]>
  /** Validates, then inserts or replaces. */
  save(record: T): Promise<void>
  remove(id: string): Promise<void>
}

export interface Store {
  profile: Repository<UserProfile>
  settings: Repository<AppSettings>
  equipmentProfiles: Repository<EquipmentProfile>
  equipment: Repository<EquipmentItem>
  exercises: Repository<Exercise>
  plans: Repository<Plan>
  /** Applies approved writes together and remembers them for undo. */
  applyChange(change: ChangeSet): Promise<void>
  undoLastChange(): Promise<void>
  exportBackup(now: string): Promise<Backup>
  /** Replaces everything with already validated data. */
  restore(data: AppData): Promise<void>
  /** Calls `listener` now and after every write. Returns a function that stops. */
  watch(
    listener: (data: StoredData) => void,
    onError: (error: unknown) => void,
  ): () => void
  close(): void
}

function repository<T extends { id: string }>(
  table: Table<T, string>,
  schema: z.ZodType<T>,
): Repository<T> {
  return {
    get: (id) => table.get(id),
    list: () => table.toArray(),
    save: async (record) => {
      await table.put(schema.parse(record))
    },
    remove: (id) => table.delete(id),
  }
}

export async function openStore(name?: string): Promise<Store> {
  const db = new HomeGymDb(name)
  await db.open()
  await seedDatabase(db, new Date().toISOString())

  const dataTables = [
    db.profile,
    db.settings,
    db.equipmentProfiles,
    db.equipment,
    db.exercises,
    db.plans,
  ]

  const tables = {
    equipment: repository(db.equipment, equipmentItemSchema),
    exercises: repository(db.exercises, exerciseSchema),
    plans: repository(db.plans, planSchema),
  }

  const readData = async (): Promise<AppData> => {
    const settings = await db.settings.get('app')
    if (!settings) throw new Error('Settings are missing')
    return {
      profile: (await db.profile.get('user')) ?? null,
      settings,
      equipmentProfiles: await db.equipmentProfiles.toArray(),
      equipment: await db.equipment.toArray(),
      exercises: await db.exercises.toArray(),
      plans: await db.plans.toArray(),
    }
  }

  /**
   * Moves each record from `from` to `to`. Refuses if a record has been changed since,
   * so nothing newer is silently overwritten.
   */
  const write = async (
    writes: Write[],
    from: 'before' | 'after',
    to: 'before' | 'after',
  ) => {
    for (const change of writes) {
      const expected = change[from]
      const next = change[to]
      const id = (expected ?? next)!.id
      const repo = tables[change.table] as Repository<{ id: string; updatedAt: string }>
      const current = await repo.get(id)
      if (current?.updatedAt !== expected?.updatedAt) {
        throw new Error('Something was edited since then, so this can’t be applied.')
      }
      if (next) await repo.save(next)
      else await repo.remove(id)
    }
  }

  return {
    profile: repository(db.profile, userProfileSchema),
    settings: repository(db.settings, appSettingsSchema),
    equipmentProfiles: repository(db.equipmentProfiles, equipmentProfileSchema),
    ...tables,

    applyChange: (change) =>
      db.transaction('rw', [...dataTables, db.lastChange], async () => {
        await write(change.writes, 'before', 'after')
        await db.lastChange.put({ ...change, id: 'last' })
      }),

    undoLastChange: () =>
      db.transaction('rw', [...dataTables, db.lastChange], async () => {
        const change = await db.lastChange.get('last')
        if (!change) return
        await write([...change.writes].reverse(), 'after', 'before')
        await db.lastChange.delete('last')
      }),

    exportBackup: async (now) => ({
      format: 'home-gym-backup',
      version: 1,
      exportedAt: now,
      data: await db.transaction('r', dataTables, readData),
    }),

    restore: async (data) => {
      const valid = appDataSchema.parse(data)
      await db.transaction('rw', [...dataTables, db.lastChange], async () => {
        await Promise.all([...dataTables, db.lastChange].map((table) => table.clear()))
        if (valid.profile) await db.profile.put(valid.profile)
        await db.settings.put(valid.settings)
        await db.equipmentProfiles.bulkPut(valid.equipmentProfiles)
        await db.equipment.bulkPut(valid.equipment)
        await db.exercises.bulkPut(valid.exercises)
        await db.plans.bulkPut(valid.plans)
      })
      await seedDatabase(db, new Date().toISOString())
    },

    watch: (listener, onError) => {
      const subscription = liveQuery(async () => {
        const data = await readData()
        const change = await db.lastChange.get('last')
        return { ...data, lastChange: change ?? null }
      }).subscribe({ next: listener, error: onError })
      return () => subscription.unsubscribe()
    },

    close: () => db.close(),
  }
}
