import { describe, expect, it } from 'vitest'
import example from '../../profiles/example.profile.json'
import { sampleData } from '../testing/fixtures.ts'
import { parseBackup } from './backup.ts'
import { appDataSchema } from './schemas/backup.ts'
import { equipmentItemSchema } from './schemas/equipment.ts'
import { userProfileSchema } from './schemas/profile.ts'

const backup = () => ({
  format: 'home-gym-backup',
  version: 1,
  exportedAt: '2026-03-01T12:00:00.000Z',
  data: sampleData(),
})

describe('schemas', () => {
  it('accepts the sample profile and all seed data', () => {
    expect(userProfileSchema.safeParse(example).success).toBe(true)
    expect(appDataSchema.safeParse(sampleData()).error).toBeUndefined()
  })

  it('rejects unknown fields and non-web links', () => {
    expect(userProfileSchema.safeParse({ ...example, apiKey: 'x' }).success).toBe(false)
    const item = sampleData().equipment[0]
    expect(
      equipmentItemSchema.safeParse({ ...item, url: 'javascript:alert(1)' }).success,
    ).toBe(false)
  })
})

describe('parseBackup', () => {
  it('accepts a valid backup', () => {
    expect(parseBackup(JSON.stringify(backup()))).toMatchObject({ ok: true })
  })

  const sampleBackup = (version: number) => ({ ...backup(), version })

  it.each([
    ['not JSON', 'nonsense'],
    ['an unknown version', JSON.stringify(sampleBackup(6))],
    [
      'equipment without its profile',
      JSON.stringify({
        ...backup(),
        data: {
          ...sampleData(),
          equipmentProfiles: sampleData().equipmentProfiles.slice(0, 1),
        },
      }),
    ],
  ])('rejects %s', (_, text) => {
    expect(parseBackup(text)).toMatchObject({ ok: false })
  })
})
