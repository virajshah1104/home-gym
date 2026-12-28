import { describe, expect, it } from 'vitest'
import { NOW, sampleData } from '../testing/fixtures.ts'
import { parseProposal } from './parse.ts'
import { buildPrompt } from './prompt.ts'
import { reviewProposal } from './review.ts'
import type { AiProposal } from './proposal.ts'

const reply = (operations: unknown[]) =>
  JSON.stringify({
    format: 'home-gym-proposal',
    version: 1,
    summary: 'Test change',
    operations,
  })

function review(operations: unknown[]) {
  const parsed = parseProposal(reply(operations))
  if (!parsed.ok) throw new Error(parsed.error)
  return reviewProposal(parsed.proposal, sampleData(), NOW)
}

const pushUp = {
  type: 'add_exercise',
  ref: 'deficit',
  exercise: {
    name: 'Deficit push-up',
    slot: 'horizontal_push',
    primaryMuscles: ['chest'],
    requires: ['dumbbells'],
    difficulty: 'beginner',
  },
} satisfies Record<string, unknown>

describe('parseProposal', () => {
  it('reads JSON wrapped in chat text and a code fence', () => {
    const text = `Sure!\n\`\`\`json\n${reply([pushUp])}\n\`\`\`\nDone.`
    expect(parseProposal(text)).toMatchObject({ ok: true })
  })

  it.each([
    ['plain text', 'I added it.'],
    ['an unknown operation', reply([{ type: 'delete_equipment', id: 'home-mat' }])],
    [
      'an AI trying to mark its exercise reviewed',
      reply([{ ...pushUp, exercise: { ...pushUp.exercise, reviewed: true } }]),
    ],
  ])('rejects %s', (_, text) => {
    expect(parseProposal(text)).toMatchObject({ ok: false })
  })
})

describe('reviewProposal', () => {
  it('adds an unreviewed exercise and pins it into the plan', () => {
    const result = review([
      pushUp,
      { type: 'set_plan_slot', slotId: 'a-press', exerciseId: 'deficit' },
    ])
    expect(result.errors).toEqual([])
    expect(result.writes).toMatchObject([
      { table: 'exercises', after: { id: 'ai-deficit-push-up', reviewed: false } },
      { table: 'plans', after: { pins: { 'a-press': 'ai-deficit-push-up' } } },
    ])
  })

  it('merges updates to one item into one write with a diff', () => {
    const result = review([
      {
        type: 'update_equipment',
        equipmentId: 'home-dumbbells',
        changes: { weights: [{ value: 40, unit: 'lb', count: 2 }] },
      },
      {
        type: 'update_equipment',
        equipmentId: 'home-dumbbells',
        changes: { name: 'Hex dumbbells' },
      },
    ])
    expect(result.writes).toHaveLength(1)
    expect(result.writes[0]).toMatchObject({
      before: { name: 'All in Motion rubber hex dumbbells' },
      after: { name: 'Hex dumbbells', weights: [{ value: 40 }] },
    })
    expect(result.preview[0].lines[0]).toContain('2 × 40 lb')
  })

  it.each([
    ['equipment from another profile', 'gym-bench'],
    ['unknown equipment', 'nope'],
  ])('refuses %s', (_, equipmentId) => {
    const result = review([
      { type: 'update_equipment', equipmentId, changes: { name: 'X' } },
    ])
    expect(result.errors).toHaveLength(1)
  })

  it.each([
    ['needs missing equipment', 'lat-pulldown', 'b-pulldown'],
    ['trains the wrong movement', 'db-curl', 'a-squat'],
  ])('refuses a plan change that %s', (_, exerciseId, slotId) => {
    const result = review([{ type: 'set_plan_slot', slotId, exerciseId }])
    expect(result.errors).toHaveLength(1)
    expect(result.writes).toEqual([])
  })

  it('lets a plan use equipment added in the same proposal', () => {
    const result = review([
      { type: 'set_plan_slot', slotId: 'b-pulldown', exerciseId: 'pull-up' },
      { type: 'add_equipment', item: { kind: 'pull_up_bar', name: 'Door bar' } },
    ] satisfies AiProposal['operations'])
    expect(result.errors).toEqual([])
  })
})

it('keeps personal details out of the prompt', () => {
  const data = sampleData()
  data.profile = {
    ...data.profile!,
    displayName: 'Secretname',
    health: { hasLimitations: true, notes: 'SecretKnee' },
    body: { heightCm: 183, weight: { value: 91.7, unit: 'kg' } },
  }
  const prompt = buildPrompt(data, 'Add a bar')
  for (const secret of ['Secretname', 'SecretKnee', '183', '91.7', 'vegetarian']) {
    expect(prompt).not.toContain(secret)
  }
  expect(prompt).toContain('home-dumbbells')
  expect(prompt).not.toContain('gym-bench')
})
