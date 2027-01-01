import type { BackupData } from './schemas/backup.ts'
import type { LoggedSet, WorkoutSession } from './schemas/workout.ts'

interface Stamped {
  id: string
  createdAt: string
  updatedAt: string
}

export interface MergeReport {
  workoutsAdded: number
  workoutsUpdated: number
  added: number
  updated: number
  /** An unfinished workout was left out because this device has its own. */
  skippedUnfinished: boolean
}

type Choose<T> = (local: T, incoming: T) => T

const newest = <T extends Stamped>(local: T, incoming: T): T =>
  incoming.updatedAt > local.updatedAt ? incoming : local

/**
 * For records every device creates by itself, such as the preset equipment: an edited
 * copy beats an untouched one, however recently the untouched one was created.
 */
const editedThenNewest = <T extends Stamped>(local: T, incoming: T): T => {
  const edited = (record: T) => record.updatedAt !== record.createdAt
  if (edited(local) !== edited(incoming)) return edited(local) ? local : incoming
  return newest(local, incoming)
}

function mergeRecords<T extends Stamped>(
  local: T[],
  incoming: T[],
  pick: Choose<T>,
  report: MergeReport,
): T[] {
  const merged = new Map(local.map((record) => [record.id, record]))
  for (const record of incoming) {
    const mine = merged.get(record.id)
    if (!mine) {
      merged.set(record.id, record)
      report.added += 1
    } else if (pick(mine, record) !== mine) {
      merged.set(record.id, record)
      report.updated += 1
    }
  }
  return [...merged.values()]
}

/** A workout and its sets travel together, so removed sets don't come back. */
function mergeWorkouts(local: BackupData, incoming: BackupData, report: MergeReport) {
  const sessions = new Map<string, WorkoutSession>(local.sessions.map((s) => [s.id, s]))
  const fromIncoming = new Set<string>()
  const busy = local.sessions.find((s) => s.status === 'in_progress')

  for (const session of incoming.sessions) {
    const mine = sessions.get(session.id)
    if (mine && newest(mine, session) === mine) continue
    if (!mine && session.status === 'in_progress' && busy) {
      report.skippedUnfinished = true
      continue
    }
    if (mine) report.workoutsUpdated += 1
    else if (session.status === 'completed') report.workoutsAdded += 1
    sessions.set(session.id, session)
    fromIncoming.add(session.id)
  }

  const sets: LoggedSet[] = [
    ...local.sets.filter((set) => !fromIncoming.has(set.sessionId)),
    ...incoming.sets.filter((set) => fromIncoming.has(set.sessionId)),
  ]
  return { sessions: [...sessions.values()], sets }
}

const lastTrained = (data: BackupData) =>
  data.sessions
    .filter((s) => s.status === 'completed')
    .reduce((latest, s) => (s.startedAt > latest ? s.startedAt : latest), '')

/**
 * Combines a backup with what is on this device. It adds and updates by ID and never
 * removes anything, so deletions made on the other device don't carry over.
 */
export function mergeData(
  local: BackupData,
  incoming: BackupData,
): { data: BackupData; report: MergeReport } {
  const report: MergeReport = {
    workoutsAdded: 0,
    workoutsUpdated: 0,
    added: 0,
    updated: 0,
    skippedUnfinished: false,
  }
  const one = <T extends Stamped>(
    mine: T | null,
    theirs: T | null,
    pick: Choose<T>,
  ): T | null => {
    if (!theirs) return mine
    if (!mine) {
      report.added += 1
      return theirs
    }
    const chosen = pick(mine, theirs)
    if (chosen !== mine) report.updated += 1
    return chosen
  }

  const workouts = mergeWorkouts(local, incoming, report)

  // Whichever device trained last knows where the A/B/C rotation is
  const mine = lastTrained(local)
  const theirs = lastTrained(incoming)
  const settings =
    mine === theirs
      ? editedThenNewest(local.settings, incoming.settings)
      : theirs > mine
        ? incoming.settings
        : local.settings

  return {
    report,
    data: {
      profile: one(local.profile, incoming.profile, editedThenNewest),
      settings,
      equipmentProfiles: mergeRecords(
        local.equipmentProfiles,
        incoming.equipmentProfiles,
        editedThenNewest,
        report,
      ),
      equipment: mergeRecords(
        local.equipment,
        incoming.equipment,
        editedThenNewest,
        report,
      ),
      exercises: mergeRecords(
        local.exercises,
        incoming.exercises,
        editedThenNewest,
        report,
      ),
      plans: mergeRecords(local.plans, incoming.plans, editedThenNewest, report),
      ...workouts,
      bodyWeights: mergeRecords(local.bodyWeights, incoming.bodyWeights, newest, report),
      mealPlans: mergeRecords(local.mealPlans, incoming.mealPlans, newest, report),
      foodLogs: mergeRecords(local.foodLogs, incoming.foodLogs, newest, report),
      nutrition: one(local.nutrition, incoming.nutrition, newest),
    },
  }
}

export function describeMerge(report: MergeReport): string {
  const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
  const parts = [
    report.workoutsAdded && `${count(report.workoutsAdded, 'workout')} added`,
    report.workoutsUpdated && `${count(report.workoutsUpdated, 'workout')} updated`,
    report.added && `${count(report.added, 'other item')} added`,
    report.updated && `${count(report.updated, 'other item')} updated`,
    report.skippedUnfinished && 'the unfinished workout in the file was left out',
  ].filter(Boolean)
  return parts.length ? `Merged: ${parts.join(', ')}.` : 'Nothing new in that backup.'
}
