import { expect, it } from 'vitest'
import { NOW, sampleProfile } from '../testing/fixtures.ts'
import { weighInFromEdit, withLatestWeight } from './bodyWeight.ts'
import { currentWeightKg } from './nutrition.ts'

const entry = (date: string, value: number) => ({
  id: `bw-${date}`,
  date,
  weight: { value, unit: 'kg' as const },
  createdAt: NOW,
  updatedAt: NOW,
})

it('makes a weight edited in the profile count, even with older weigh-ins', () => {
  const weighIns = [entry('2026-06-01', 70)]
  const shown = withLatestWeight(sampleProfile, weighIns)
  expect(shown.body.weight?.value).toBe(70)
  expect(weighInFromEdit(shown, shown, weighIns, '2027-01-01', NOW)).toBeNull()

  const edited = {
    ...shown,
    body: { ...shown.body, weight: { value: 80, unit: 'kg' as const } },
  }
  const added = weighInFromEdit(shown, edited, weighIns, '2027-01-01', NOW)!
  expect(added).toMatchObject({ id: 'bw-2027-01-01', weight: { value: 80 } })
  expect(currentWeightKg(edited, [...weighIns, added])).toBe(80)
})
