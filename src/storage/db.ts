import Dexie, { type Table } from 'dexie'
import type { ChangeSet } from '../domain/changes.ts'
import type { AppSettings } from '../domain/schemas/backup.ts'
import type { BodyWeight } from '../domain/schemas/body.ts'
import type { EquipmentItem, EquipmentProfile } from '../domain/schemas/equipment.ts'
import type { Exercise } from '../domain/schemas/exercise.ts'
import type { FoodLog, MealPlan, NutritionSettings } from '../domain/schemas/nutrition.ts'
import type { Plan } from '../domain/schemas/plan.ts'
import type { UserProfile } from '../domain/schemas/profile.ts'
import type { LoggedSet, WorkoutSession } from '../domain/schemas/workout.ts'

export class HomeGymDb extends Dexie {
  profile!: Table<UserProfile, string>
  settings!: Table<AppSettings, string>
  equipmentProfiles!: Table<EquipmentProfile, string>
  equipment!: Table<EquipmentItem, string>
  exercises!: Table<Exercise, string>
  plans!: Table<Plan, string>
  lastChange!: Table<ChangeSet & { id: 'last' }, string>
  sessions!: Table<WorkoutSession, string>
  sets!: Table<LoggedSet, string>
  bodyWeights!: Table<BodyWeight, string>
  mealPlans!: Table<MealPlan, string>
  foodLogs!: Table<FoodLog, string>
  nutrition!: Table<NutritionSettings, string>

  constructor(name = 'home-gym') {
    super(name)
    // Add a new version() for every schema change; never edit a released one
    this.version(1).stores({
      profile: 'id',
      settings: 'id',
      equipmentProfiles: 'id',
      equipment: 'id',
      exercises: 'id',
      plans: 'id',
      lastChange: 'id',
    })
    // Phase 2: workout history. Existing tables carry over unchanged.
    this.version(2).stores({
      sessions: 'id, status',
      sets: 'id, sessionId, exerciseId',
    })
    // Body weight and nutrition. Only adds tables, so earlier data is untouched.
    this.version(3).stores({
      bodyWeights: 'id, date',
      mealPlans: 'id',
      foodLogs: 'id, date',
      nutrition: 'id',
    })
  }
}
