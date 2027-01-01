import type { AppData } from './schemas/backup.ts'
import type { BodyWeight } from './schemas/body.ts'
import type { EquipmentItem } from './schemas/equipment.ts'
import type { FoodLog, MealPlan, NutritionSettings } from './schemas/nutrition.ts'
import type { Exercise } from './schemas/exercise.ts'
import type { Plan } from './schemas/plan.ts'
import type { WorkoutHistory } from './stats.ts'
import type { ActiveWorkout } from './workout.ts'

/** One record before and after a change. `null` means it did not exist. */
export type Write =
  | { table: 'equipment'; before: EquipmentItem | null; after: EquipmentItem | null }
  | { table: 'exercises'; before: Exercise | null; after: Exercise | null }
  | { table: 'plans'; before: Plan | null; after: Plan | null }

/** An applied change, kept so it can be undone. */
export interface ChangeSet {
  summary: string
  appliedAt: string
  writes: Write[]
}

export type StoredData = AppData & {
  lastChange: ChangeSet | null
  /** The workout in progress, if any. */
  workout: ActiveWorkout | null
  history: WorkoutHistory
  /** Oldest first. */
  bodyWeights: BodyWeight[]
  mealPlans: MealPlan[]
  foodLogs: FoodLog[]
  nutrition: NutritionSettings | null
}
