import { muscleGroups, type Exercise } from './schemas/exercise.ts'
import type { Prescription } from './schemas/plan.ts'
import type { LoggedSet, WorkoutSession } from './schemas/workout.ts'

/** Completed workouts, newest first, and the sets logged in them. */
export interface WorkoutHistory {
  sessions: WorkoutSession[]
  sets: LoggedSet[]
}

interface PlannedSlot {
  exerciseId: string | null
  prescription: Prescription
}

const LIFT_SECONDS = 1.5
const SETUP_SECONDS = 60

export const setCount = (slots: PlannedSlot[]) =>
  slots.reduce((total, s) => total + (s.exerciseId ? s.prescription.sets : 0), 0)

/** A rough length from tempo, rest and setting up, rounded to five minutes. */
export function estimateMinutes(
  slots: PlannedSlot[],
  library: ReadonlyMap<string, Exercise>,
): number {
  const seconds = slots.reduce((total, { exerciseId, prescription }) => {
    const exercise = exerciseId ? library.get(exerciseId) : undefined
    if (!exercise) return total
    const { sets, reps, holdSeconds, restSeconds, lowerSeconds = 2 } = prescription
    const oneSide =
      exercise.tracking === 'duration'
        ? holdSeconds
        : ((reps[0] + reps[1]) / 2) * (lowerSeconds + LIFT_SECONDS)
    const work = oneSide * (exercise.perSide ? 2 : 1)
    return total + sets * (work + restSeconds) + SETUP_SECONDS
  }, 0)
  return seconds ? Math.max(5, Math.round(seconds / 300) * 5) : 0
}

/** The body parts mainly worked, in workout order. */
export function muscleGroupsFor(
  slots: PlannedSlot[],
  library: ReadonlyMap<string, Exercise>,
): string[] {
  const muscles = slots.flatMap(
    ({ exerciseId }) => library.get(exerciseId ?? '')?.primaryMuscles ?? [],
  )
  const labels = muscles.flatMap(
    (muscle) =>
      Object.values(muscleGroups).find((group) => group.muscles.includes(muscle))
        ?.label ?? [],
  )
  return [...new Set(labels)]
}

/** Midnight on the Monday of that week, in local time. */
function weekStart(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

export function daysAgo(time: string, now: Date): string {
  const day = (date: Date) =>
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  const days = Math.round((day(now) - day(new Date(time))) / 86_400_000)
  return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`
}

/**
 * This week's workouts, and how many weeks in a row have had one. A week without a
 * workout yet doesn't end the streak until it's over.
 */
export function weeklyStats(sessions: WorkoutSession[], now: Date) {
  const weeks = new Map<number, number>()
  for (const session of sessions) {
    const week = weekStart(new Date(session.startedAt)).getTime()
    weeks.set(week, (weeks.get(week) ?? 0) + 1)
  }
  const cursor = weekStart(now)
  const thisWeek = weeks.get(cursor.getTime()) ?? 0
  if (!thisWeek) cursor.setDate(cursor.getDate() - 7)
  let streak = 0
  while (weeks.has(cursor.getTime())) {
    streak += 1
    cursor.setDate(cursor.getDate() - 7)
  }
  return { thisWeek, streak }
}
