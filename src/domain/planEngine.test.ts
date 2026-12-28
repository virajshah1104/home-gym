import { describe, expect, it } from 'vitest'
import { homePreset, publicGymPreset } from '../data/equipmentPresets.ts'
import { builtinExercises } from '../data/exercises.ts'
import { beginnerAbc } from '../data/planTemplates.ts'
import { NOW } from '../testing/fixtures.ts'
import { capabilitiesOf, missingFor } from './equipment.ts'
import { diffPlans, generatePlan } from './planEngine.ts'
import type { EquipmentItem } from './schemas/equipment.ts'
import type { Plan } from './schemas/plan.ts'

const home = homePreset(NOW).items
const gym = publicGymPreset(NOW).items

function build(items: EquipmentItem[], extra: { previous?: Plan } = {}) {
  return generatePlan(beginnerAbc, {
    exercises: builtinExercises,
    capabilities: capabilitiesOf(items),
    experience: 'beginner',
    equipmentProfileId: 'home',
    now: NOW,
    ...extra,
  })
}

const picks = (plan: Plan) =>
  Object.fromEntries(
    plan.days.flatMap((day) => day.slots.map((slot) => [slot.id, slot.exerciseId])),
  )

const without = (id: string) => home.filter((item) => item.id !== id)

describe('generatePlan', () => {
  it('fills the A/B/C rotation from the home equipment', () => {
    expect(picks(build(home))).toEqual({
      'a-squat': 'db-goblet-squat',
      'a-press': 'db-bench-press',
      'a-row': 'db-one-arm-row',
      'a-core': 'dead-bug',
      'b-hinge': 'db-romanian-deadlift',
      'b-shoulder-press': 'db-seated-shoulder-press',
      'b-pulldown': 'db-pullover',
      'b-arms': 'db-curl',
      'c-lunge': 'db-reverse-lunge',
      'c-incline-press': 'db-incline-press',
      'c-row': 'db-chest-supported-row',
      'c-core': 'side-plank',
    })
  })

  it('uses gym equipment in the public gym', () => {
    expect(picks(build(gym))).toMatchObject({
      'a-row': 'seated-cable-row',
      'b-pulldown': 'lat-pulldown',
    })
  })

  it('only picks exercises the equipment allows', () => {
    for (const items of [home, gym, without('home-bench'), []]) {
      const capabilities = capabilitiesOf(items)
      for (const id of Object.values(picks(build(items)))) {
        const exercise = builtinExercises.find((e) => e.id === id)
        if (exercise) expect(missingFor(exercise, capabilities)).toEqual([])
      }
    }
  })

  it('uses the band pulldown once a door anchor is turned on', () => {
    const anchored = home.map((item) =>
      item.kind === 'resistance_bands' ? { ...item, hasDoorAnchor: true } : item,
    )
    expect(picks(build(anchored))['b-pulldown']).toBe('band-lat-pulldown')
  })

  it('falls back to a row when no vertical pull is possible', () => {
    const bandsOnly = home.filter((item) => item.kind === 'resistance_bands')
    const exercise = builtinExercises.find(
      (e) => e.id === picks(build(bandsOnly))['b-pulldown'],
    )
    expect(exercise?.slot).toBe('horizontal_pull')
  })

  it('keeps approved choices while they are possible', () => {
    const pinned = { ...build(home), pins: { 'a-press': 'push-up' } }
    const rebuilt = build(home, { previous: pinned })
    expect(picks(rebuilt)['a-press']).toBe('push-up')
    expect(rebuilt.createdAt).toBe(pinned.createdAt)
  })

  it('reports what an equipment change would alter', () => {
    const changes = diffPlans(build(home), build(without('home-bench')))
    expect(changes).toContainEqual(
      expect.objectContaining({
        slotId: 'a-press',
        from: 'db-bench-press',
        to: 'db-floor-press',
      }),
    )
    expect(diffPlans(build(home), build(home))).toEqual([])
  })

  it('does not use unreviewed exercises unless chosen', () => {
    const exercises = builtinExercises.map((e) =>
      e.id === 'db-goblet-squat' ? { ...e, id: 'ai-squat', reviewed: false } : e,
    )
    const plan = generatePlan(beginnerAbc, {
      exercises,
      capabilities: capabilitiesOf(home),
      experience: 'beginner',
      equipmentProfileId: 'home',
      now: NOW,
    })
    expect(picks(plan)['a-squat']).not.toBe('ai-squat')
  })
})
