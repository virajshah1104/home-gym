import example from '../../profiles/example.profile.json'
import { homePreset, publicGymPreset } from '../data/equipmentPresets.ts'
import { builtinExercises } from '../data/exercises.ts'
import { beginnerAbc } from '../data/planTemplates.ts'
import { capabilitiesOf } from '../domain/equipment.ts'
import { generatePlan } from '../domain/planEngine.ts'
import type { AppData } from '../domain/schemas/backup.ts'
import { userProfileSchema } from '../domain/schemas/profile.ts'

export const NOW = '2026-03-01T12:00:00.000Z'

export const sampleProfile = userProfileSchema.parse(example)

/** A freshly set-up app: sample profile, both preset profiles and a Home plan. */
export function sampleData(): AppData {
  const home = homePreset(NOW)
  const gym = publicGymPreset(NOW)
  return {
    profile: sampleProfile,
    settings: {
      id: 'app',
      activeEquipmentProfileId: 'home',
      nextDayIndex: 0,
      createdAt: NOW,
      updatedAt: NOW,
    },
    equipmentProfiles: [home.profile, gym.profile],
    equipment: [...home.items, ...gym.items],
    exercises: builtinExercises,
    plans: [
      generatePlan(beginnerAbc, {
        exercises: builtinExercises,
        capabilities: capabilitiesOf(home.items),
        experience: 'beginner',
        equipmentProfileId: 'home',
        now: NOW,
      }),
    ],
  }
}
