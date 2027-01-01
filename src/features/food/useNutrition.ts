import { foods } from '../../data/foods.ts'
import { meals } from '../../data/meals.ts'
import { currentWeightKg, dietFor, suggestedTargets } from '../../domain/nutrition.ts'
import { useCurrentHour } from '../../ui/environment.ts'
import { useAppData } from '../app/appData.ts'

/** Targets and diet for the meal planner, worked out from the profile. */
export function useNutrition() {
  const { data } = useAppData()
  const year = useCurrentHour().getFullYear()
  const weightKg = currentWeightKg(data.profile, data.bodyWeights)
  const suggested =
    data.profile && weightKg ? suggestedTargets(data.profile, weightKg, year) : null

  return {
    weightKg,
    suggested,
    targets: data.nutrition?.targets ?? suggested,
    diet: dietFor(data.profile),
    mealById: new Map(meals.map((m) => [m.id, m])),
    inputs: { meals, foods, diet: dietFor(data.profile) },
  }
}
