import { addDays, localDate, weekStartOf } from './dates.ts'
import { ormKg } from './records.ts'
import type { Exercise } from './schemas/exercise.ts'
import type { LoggedSet, WorkoutSession } from './schemas/workout.ts'
import { convertWeight, toUnit, type WeightUnit } from './units.ts'
import { setVolume } from './workout.ts'

type Library = ReadonlyMap<string, Exercise>

export function totalVolume(sets: LoggedSet[], library: Library, units: WeightUnit) {
  return Math.round(
    sets.reduce((n, set) => n + setVolume(set, library.get(set.exerciseId), units), 0),
  )
}

/** Volume and workouts for each of the last `weeks` weeks, oldest first. */
export function weeklyVolume(
  sessions: WorkoutSession[],
  sets: LoggedSet[],
  library: Library,
  units: WeightUnit,
  today: string,
  weeks = 8,
) {
  const first = addDays(weekStartOf(today), -7 * (weeks - 1))
  const result = Array.from({ length: weeks }, (_, i) => ({
    weekStart: addDays(first, 7 * i),
    volume: 0,
    workouts: 0,
  }))
  const byWeek = new Map(result.map((week) => [week.weekStart, week]))
  const weekBySession = new Map<string, (typeof result)[number]>()
  for (const session of sessions) {
    const week = byWeek.get(weekStartOf(localDate(new Date(session.startedAt))))
    if (!week) continue
    week.workouts += 1
    weekBySession.set(session.id, week)
  }
  for (const set of sets) {
    const week = weekBySession.get(set.sessionId)
    if (week) week.volume += setVolume(set, library.get(set.exerciseId), units)
  }
  return result.map((week) => ({ ...week, volume: Math.round(week.volume) }))
}

export interface TrendPoint {
  sessionId: string
  startedAt: string
  /** Heaviest weight used, in the user's units. */
  weight: number
  /** Estimated 1-rep max, in the user's units. */
  orm: number
  volume: number
  reps: number
  seconds: number
}

/** How one exercise has gone, one point per workout, oldest first. */
export function exerciseTrend(
  exerciseId: string,
  sessions: WorkoutSession[],
  sets: LoggedSet[],
  library: Library,
  units: WeightUnit,
): TrendPoint[] {
  const done = sets.filter((set) => set.exerciseId === exerciseId)
  return [...sessions]
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .flatMap((session) => {
      const own = done.filter((set) => set.sessionId === session.id)
      if (!own.length) return []
      const exercise = library.get(exerciseId)
      const max = (values: number[]) => Math.max(0, ...values)
      return [
        {
          sessionId: session.id,
          startedAt: session.startedAt,
          weight: max(
            own.map((s) =>
              s.weight === null ? 0 : toUnit({ value: s.weight, unit: s.unit }, units),
            ),
          ),
          orm:
            Math.round(
              convertWeight(max(own.map((s) => ormKg(s, exercise))), 'kg', units) * 10,
            ) / 10,
          volume: totalVolume(own, library, units),
          reps: max(own.map((s) => s.reps ?? 0)),
          seconds: max(own.map((s) => s.durationSeconds ?? 0)),
        },
      ]
    })
}
