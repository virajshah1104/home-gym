import type { BodyWeight } from './schemas/body.ts'
import type { UserProfile } from './schemas/profile.ts'

/** The profile with the latest weigh-in as its body weight, which the app goes by. */
export function withLatestWeight(
  profile: UserProfile,
  bodyWeights: BodyWeight[],
): UserProfile {
  const latest = [...bodyWeights].sort((a, b) => a.date.localeCompare(b.date)).at(-1)
  if (!latest) return profile
  return { ...profile, body: { ...profile.body, weight: latest.weight } }
}

/**
 * Today's weigh-in if the weight was changed in the profile, so targets and the trend
 * follow it. Otherwise null.
 */
export function weighInFromEdit(
  before: UserProfile,
  after: UserProfile,
  bodyWeights: BodyWeight[],
  today: string,
  now: string,
): BodyWeight | null {
  const weight = after.body.weight
  const old = before.body.weight
  if (!weight || (old?.value === weight.value && old.unit === weight.unit)) return null
  const id = `bw-${today}`
  const createdAt = bodyWeights.find((entry) => entry.id === id)?.createdAt ?? now
  return { id, date: today, weight, createdAt, updatedAt: now }
}
