import { homePreset, publicGymPreset } from '../data/equipmentPresets.ts'
import { builtinExercises, LIBRARY_UPDATED_AT } from '../data/exercises.ts'
import type { HomeGymDb } from './db.ts'

/** Adds the preset equipment on first run, and new or updated built-in exercises. */
export async function seedDatabase(db: HomeGymDb, now: string): Promise<void> {
  await db.transaction(
    'rw',
    [db.settings, db.equipmentProfiles, db.equipment, db.exercises],
    async () => {
      if ((await db.equipmentProfiles.count()) === 0) {
        for (const { profile, items } of [homePreset(now), publicGymPreset(now)]) {
          await db.equipmentProfiles.put(profile)
          await db.equipment.bulkPut(items)
        }
        await db.settings.put({
          id: 'app',
          activeEquipmentProfileId: 'home',
          nextDayIndex: 0,
          createdAt: now,
          updatedAt: now,
        })
      }

      const stored = await db.exercises.bulkGet(builtinExercises.map((e) => e.id))
      const outdated = builtinExercises.filter((_, index) => {
        const existing = stored[index]
        return !existing || existing.updatedAt < LIBRARY_UPDATED_AT
      })
      await db.exercises.bulkPut(outdated)
    },
  )
}
