import { z } from 'zod'
import { backupSchema, type Backup, type BackupData } from './schemas/backup.ts'

export function describeIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 5)
    .map((issue) => `${issue.path.join('.') || '(top level)'}: ${issue.message}`)
    .join('\n')
}

function hasDuplicates(records: { id: string }[]): boolean {
  return new Set(records.map((record) => record.id)).size !== records.length
}

/** Checks the links between records, which the schema alone can't. */
export function referenceErrors(data: BackupData): string[] {
  const errors: string[] = []
  const profileIds = new Set(data.equipmentProfiles.map((profile) => profile.id))

  for (const [name, records] of Object.entries({
    equipmentProfiles: data.equipmentProfiles,
    equipment: data.equipment,
    exercises: data.exercises,
    plans: data.plans,
    sessions: data.sessions,
    sets: data.sets,
    bodyWeights: data.bodyWeights,
    mealPlans: data.mealPlans,
    foodLogs: data.foodLogs,
  })) {
    if (hasDuplicates(records)) errors.push(`${name} contains duplicate IDs`)
  }
  const sessionIds = new Set(data.sessions.map((session) => session.id))
  if (data.sets.some((set) => !sessionIds.has(set.sessionId))) {
    errors.push('Some sets belong to a workout that is missing')
  }
  if (data.sessions.filter((s) => s.status === 'in_progress').length > 1) {
    errors.push('More than one workout is in progress')
  }
  if (!profileIds.has(data.settings.activeEquipmentProfileId)) {
    errors.push('The active equipment profile is missing')
  }
  if (data.equipment.some((item) => !profileIds.has(item.profileId))) {
    errors.push('Some equipment belongs to a profile that is missing')
  }
  return errors
}

export type BackupResult = { ok: true; backup: Backup } | { ok: false; error: string }

export function parseBackup(text: string): BackupResult {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' }
  }

  const parsed = backupSchema.safeParse(json)
  if (!parsed.success) {
    return { ok: false, error: `Not a valid backup:\n${describeIssues(parsed.error)}` }
  }
  const errors = referenceErrors(parsed.data.data)
  return errors.length
    ? { ok: false, error: `Not a valid backup:\n${errors.join('\n')}` }
    : { ok: true, backup: parsed.data }
}
