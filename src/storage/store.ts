import { liveQuery, type Table } from 'dexie'
import type { z } from 'zod'
import { beginnerAbc } from '../data/planTemplates.ts'
import { referenceErrors } from '../domain/backup.ts'
import type { ChangeSet, StoredData, Write } from '../domain/changes.ts'
import { mergeData, type MergeReport } from '../domain/merge.ts'
import {
  appSettingsSchema,
  backupDataSchema,
  type AppData,
  type AppSettings,
  type Backup,
  type BackupData,
} from '../domain/schemas/backup.ts'
import { bodyWeightSchema, type BodyWeight } from '../domain/schemas/body.ts'
import {
  foodLogSchema,
  mealPlanSchema,
  nutritionSettingsSchema,
  type FoodLog,
  type MealPlan,
  type NutritionSettings,
} from '../domain/schemas/nutrition.ts'
import {
  equipmentItemSchema,
  equipmentProfileSchema,
  type EquipmentItem,
  type EquipmentProfile,
} from '../domain/schemas/equipment.ts'
import { exerciseSchema, type Exercise } from '../domain/schemas/exercise.ts'
import { planSchema, type Plan } from '../domain/schemas/plan.ts'
import { userProfileSchema, type UserProfile } from '../domain/schemas/profile.ts'
import type { WorkoutHistory } from '../domain/stats.ts'
import {
  loggedSetSchema,
  workoutSessionSchema,
  type LoggedSet,
  type WorkoutSession,
} from '../domain/schemas/workout.ts'
import {
  advanceQueue,
  discardSession,
  finishSession,
  logSet,
  removeSet,
  type ActiveWorkout,
  type SetEntry,
} from '../domain/workout.ts'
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
  sessions: Repository<WorkoutSession>
  sets: Repository<LoggedSet>
  bodyWeights: Repository<BodyWeight>
  mealPlans: Repository<MealPlan>
  foodLogs: Repository<FoodLog>
  nutrition: Repository<NutritionSettings>
  /** Refuses while another workout is in progress. */
  startWorkout(session: WorkoutSession): Promise<void>
  /** Reads and writes in one step, so quick taps never overwrite each other. */
  updateWorkout(
    sessionId: string,
    change: (session: WorkoutSession) => WorkoutSession,
  ): Promise<void>
  logSet(sessionId: string, entry: SetEntry): Promise<void>
  removeSet(sessionId: string, setId: string, now: string): Promise<void>
  /** Like `updateWorkout`, so ticking items quickly keeps every tick. */
  updateMealPlan(id: string, change: (plan: MealPlan) => MealPlan): Promise<void>
  /** Completes the workout and moves the rotation on. */
  finishWorkout(sessionId: string, now: string): Promise<void>
  discardWorkout(sessionId: string, now: string): Promise<void>
  /** Applies approved writes together and remembers them for undo. */
  applyChange(change: ChangeSet): Promise<void>
  undoLastChange(): Promise<void>
  exportBackup(now: string): Promise<Backup>
  /** Replaces everything with already validated data. */
  restore(data: BackupData): Promise<void>
  /** Adds and updates from already validated data, keeping what is only here. */
  merge(data: BackupData): Promise<MergeReport>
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
  const historyTables = [db.sessions, db.sets]
  const logTables = [db.bodyWeights, db.mealPlans, db.foodLogs, db.nutrition]
  const backupTables = [...dataTables, ...historyTables, ...logTables]
  const allTables = [...backupTables, db.lastChange]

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

  const readLogs = async () => ({
    bodyWeights: await db.bodyWeights.orderBy('date').toArray(),
    mealPlans: await db.mealPlans.toArray(),
    foodLogs: await db.foodLogs.toArray(),
    nutrition: (await db.nutrition.get('nutrition')) ?? null,
  })

  const readBackupData = async (): Promise<BackupData> => ({
    ...(await readData()),
    sessions: await db.sessions.toArray(),
    sets: await db.sets.toArray(),
    ...(await readLogs()),
  })

  /** Clears every table and writes `data`. Must run inside a transaction. */
  const replaceAll = async (data: BackupData) => {
    await Promise.all(allTables.map((table) => table.clear()))
    if (data.profile) await db.profile.put(data.profile)
    await db.settings.put(data.settings)
    await db.equipmentProfiles.bulkPut(data.equipmentProfiles)
    await db.equipment.bulkPut(data.equipment)
    await db.exercises.bulkPut(data.exercises)
    await db.plans.bulkPut(data.plans)
    await db.sessions.bulkPut(data.sessions)
    await db.sets.bulkPut(data.sets)
    await db.bodyWeights.bulkPut(data.bodyWeights)
    await db.mealPlans.bulkPut(data.mealPlans)
    await db.foodLogs.bulkPut(data.foodLogs)
    if (data.nutrition) await db.nutrition.put(data.nutrition)
  }

  const requireSession = async (id: string) => {
    const session = await db.sessions.get(id)
    if (!session) throw new Error('That workout no longer exists.')
    return session
  }

  const setsOf = (sessionId: string) =>
    db.sets.where('sessionId').equals(sessionId).toArray()

  const putSession = async (session: WorkoutSession) => {
    await db.sessions.put(workoutSessionSchema.parse(session))
  }

  /** The sets from the last completed workout that did this exercise. */
  const previousSets = async (exerciseId: string) => {
    const sets = await db.sets.where('exerciseId').equals(exerciseId).toArray()
    const sessions = await db.sessions.bulkGet([...new Set(sets.map((s) => s.sessionId))])
    const latest = sessions
      .filter((session) => session?.status === 'completed')
      .sort((a, b) => b!.startedAt.localeCompare(a!.startedAt))[0]
    return sets
      .filter((set) => set.sessionId === latest?.id)
      .sort((a, b) => a.setNumber - b.setNumber)
  }

  const readWorkout = async (): Promise<ActiveWorkout | null> => {
    const session = await db.sessions.where('status').equals('in_progress').first()
    if (!session) return null
    const previous: ActiveWorkout['previous'] = {}
    for (const { exerciseId } of session.exercises) {
      previous[exerciseId] = await previousSets(exerciseId)
    }
    return { session, sets: await setsOf(session.id), previous }
  }

  const readHistory = async (): Promise<WorkoutHistory> => {
    const sessions = await db.sessions.where('status').equals('completed').toArray()
    sessions.sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    const ids = sessions.map((session) => session.id)
    return { sessions, sets: await db.sets.where('sessionId').anyOf(ids).toArray() }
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
    sessions: repository(db.sessions, workoutSessionSchema),
    sets: repository(db.sets, loggedSetSchema),
    bodyWeights: repository(db.bodyWeights, bodyWeightSchema),
    mealPlans: repository(db.mealPlans, mealPlanSchema),
    foodLogs: repository(db.foodLogs, foodLogSchema),
    nutrition: repository(db.nutrition, nutritionSettingsSchema),

    startWorkout: (session) =>
      db.transaction('rw', db.sessions, async () => {
        if (await db.sessions.where('status').equals('in_progress').count()) {
          throw new Error('Finish or discard the workout in progress first.')
        }
        await putSession(session)
      }),

    updateWorkout: (sessionId, change) =>
      db.transaction('rw', db.sessions, async () => {
        await putSession(change(await requireSession(sessionId)))
      }),

    logSet: (sessionId, entry) =>
      db.transaction('rw', historyTables, async () => {
        const session = await requireSession(sessionId)
        const result = logSet(session, await setsOf(sessionId), entry)
        await db.sets.add(loggedSetSchema.parse(result.set))
        await putSession(result.session)
      }),

    removeSet: (sessionId, setId, now) =>
      db.transaction('rw', historyTables, async () => {
        const session = await requireSession(sessionId)
        const result = removeSet(session, await setsOf(sessionId), setId, now)
        await db.sets.delete(setId)
        await db.sets.bulkPut(result.renumbered)
        await putSession(result.session)
      }),

    updateMealPlan: (id, change) =>
      db.transaction('rw', db.mealPlans, async () => {
        const plan = await db.mealPlans.get(id)
        if (!plan) throw new Error('That meal plan no longer exists.')
        await db.mealPlans.put(mealPlanSchema.parse(change(plan)))
      }),

    finishWorkout: (sessionId, now) =>
      db.transaction('rw', [...historyTables, db.settings, db.plans], async () => {
        const session = await requireSession(sessionId)
        await putSession(finishSession(session, await setsOf(sessionId), now))
        const settings = (await db.settings.get('app'))!
        const plan = await db.plans.get(session.activeGymProfileId)
        await db.settings.put({
          ...settings,
          nextDayIndex: advanceQueue(
            plan?.days ?? beginnerAbc.days,
            session.planDayId,
            settings.nextDayIndex,
          ),
          updatedAt: now,
        })
      }),

    discardWorkout: (sessionId, now) =>
      db.transaction('rw', db.sessions, async () => {
        await putSession(discardSession(await requireSession(sessionId), now))
      }),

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
      version: 4,
      exportedAt: now,
      data: await db.transaction('r', backupTables, readBackupData),
    }),

    restore: async (data) => {
      const valid = backupDataSchema.parse(data)
      await db.transaction('rw', allTables, () => replaceAll(valid))
      await seedDatabase(db, new Date().toISOString())
    },

    merge: async (data) => {
      const valid = backupDataSchema.parse(data)
      const report = await db.transaction('rw', allTables, async () => {
        const result = mergeData(await readBackupData(), valid)
        const merged = backupDataSchema.parse(result.data)
        const errors = referenceErrors(merged)
        if (errors.length) throw new Error(`Couldn’t merge: ${errors.join(', ')}`)
        await replaceAll(merged)
        return result.report
      })
      await seedDatabase(db, new Date().toISOString())
      return report
    },

    watch: (listener, onError) => {
      const subscription = liveQuery(async () => {
        const data = await readData()
        const change = await db.lastChange.get('last')
        return {
          ...data,
          lastChange: change ?? null,
          workout: await readWorkout(),
          history: await readHistory(),
          ...(await readLogs()),
        }
      }).subscribe({ next: listener, error: onError })
      return () => subscription.unsubscribe()
    },

    close: () => db.close(),
  }
}
