import Dexie, { type Table } from 'dexie'
import type { ChangeSet } from '../domain/changes.ts'
import type { AppSettings } from '../domain/schemas/backup.ts'
import type { EquipmentItem, EquipmentProfile } from '../domain/schemas/equipment.ts'
import type { Exercise } from '../domain/schemas/exercise.ts'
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
  }
}
