const DAY = 86_400_000
/** Enough new workouts to be worth a first backup. */
const FIRST_BACKUP_WORKOUTS = 3
const STALE_DAYS = 14
const SNOOZE_DAYS = 3

/**
 * How many workouts are waiting to be backed up, or 0 when there's no need to ask yet.
 * Both times are ISO strings, empty if never.
 */
export function workoutsToBackUp(
  sessions: { startedAt: string }[],
  lastBackup: string,
  snoozedAt: string,
  now: Date,
): number {
  const age = (time: string) => (now.getTime() - Date.parse(time)) / DAY
  if (snoozedAt && age(snoozedAt) < SNOOZE_DAYS) return 0
  const waiting = sessions.filter((s) => !lastBackup || s.startedAt > lastBackup).length
  if (!lastBackup) return waiting >= FIRST_BACKUP_WORKOUTS ? waiting : 0
  return age(lastBackup) >= STALE_DAYS ? waiting : 0
}
