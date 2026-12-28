import { beginnerAbc } from '../../data/planTemplates.ts'
import { capabilitiesOf, equipmentKey } from '../../domain/equipment.ts'
import { nowIso } from '../../domain/ids.ts'
import { diffPlans, generatePlan } from '../../domain/planEngine.ts'
import type { Plan } from '../../domain/schemas/plan.ts'
import { useAppData } from '../app/appData.ts'

/** The active equipment profile's plan, and what regenerating it would change. */
export function usePlan() {
  const { store, data } = useAppData()
  const { settings, exercises } = data
  const equipmentProfile = data.equipmentProfiles.find(
    (p) => p.id === settings.activeEquipmentProfileId,
  )!
  const capabilities = capabilitiesOf(
    data.equipment.filter((item) => item.profileId === equipmentProfile.id),
  )
  const plan = data.plans.find((p) => p.id === equipmentProfile.id)

  const build = (options: { resetPins?: boolean } = {}): Plan =>
    generatePlan(beginnerAbc, {
      exercises,
      capabilities,
      experience: data.profile?.experience ?? 'beginner',
      pins: options.resetPins ? {} : plan?.pins,
      equipmentProfileId: equipmentProfile.id,
      previous: plan,
      now: nowIso(),
    })

  const key = equipmentKey(capabilities)
  // Only ask when the equipment change would actually change the plan
  const needsReview =
    plan !== undefined && plan.equipmentKey !== key && diffPlans(plan, build()).length > 0

  return {
    equipmentProfile,
    capabilities,
    plan,
    needsReview,
    build,
    exerciseById: new Map(exercises.map((e) => [e.id, e])),
    save: (next: Plan) => store.plans.save(next),
    keepCurrent: () =>
      plan && store.plans.save({ ...plan, equipmentKey: key, updatedAt: nowIso() }),
  }
}
