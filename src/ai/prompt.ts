import { z } from 'zod'
import type { AppData } from '../domain/schemas/backup.ts'
import { experienceLabels, goalLabels } from '../domain/schemas/profile.ts'
import { aiProposalSchema } from './proposal.ts'

/**
 * A prompt for any external assistant. It deliberately sends only the goal, experience
 * level, active equipment, current plan and exercise list: no name, body, health,
 * schedule or diet details.
 */
export function buildPrompt(data: AppData, request: string): string {
  const profileId = data.settings.activeEquipmentProfileId
  const equipment = data.equipment
    .filter((item) => item.profileId === profileId)
    .map(({ id, kind, name, weights, bands, benchPositions, capabilities }) => ({
      id,
      kind,
      name,
      weights,
      bands: bands?.map((band) => band.label),
      benchPositions,
      capabilities,
    }))

  const names = new Map(data.exercises.map((e) => [e.id, e.name]))
  const plan = data.plans
    .find((p) => p.id === profileId)
    ?.days.map((day) => ({
      day: day.name,
      slots: day.slots.map((slot) => ({
        slotId: slot.id,
        movement: slot.slot,
        exercise: slot.exerciseId ? names.get(slot.exerciseId) : null,
      })),
    }))

  const exercises = data.exercises.map((e) => `${e.id} (${e.slot})`).join(', ')
  const format = z.toJSONSchema(aiProposalSchema, { io: 'input' })

  return [
    'You help with a strength training app. Propose changes; a person reviews them.',
    '',
    `Goal: ${data.profile ? goalLabels[data.profile.goal] : 'General fitness'}`,
    `Experience: ${data.profile ? experienceLabels[data.profile.experience] : 'Unknown'}`,
    `Equipment (active setup): ${JSON.stringify(equipment)}`,
    `Current plan: ${JSON.stringify(plan ?? 'none')}`,
    `Existing exercise IDs: ${exercises}`,
    '',
    'My request:',
    request.trim() || 'Suggest useful improvements for my equipment and goal.',
    '',
    'Rules:',
    '- Reply with ONE JSON object only, matching the schema below. No other text.',
    '- Only add equipment I mention or link. If you can’t open a link, don’t guess its',
    '  details: leave them out.',
    '- For machines or custom equipment, list what they allow in "capabilities".',
    '- To use a new exercise in the plan, give set_plan_slot its "ref" as exerciseId.',
    '- Do not diagnose pain or injuries or give medical advice.',
    '',
    `JSON Schema: ${JSON.stringify(format)}`,
  ].join('\n')
}
