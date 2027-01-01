import type { Exercise } from './schemas/exercise.ts'
import type { LoggedSet, WorkoutSession } from './schemas/workout.ts'
import { convertWeight } from './units.ts'

export type RecordKind = 'weight' | 'reps' | 'orm' | 'hold'

export interface PersonalRecord {
  exerciseId: string
  sessionId: string
  kind: RecordKind
  /** The set that earned it. */
  set: LoggedSet
}

/** Estimates get unreliable for long sets, so only these count towards a 1-rep max. */
const ORM_REPS = 15
/** Converting between kg and lb leaves tiny differences that aren't progress. */
const EPSILON = 0.05

const weightKg = (set: LoggedSet) =>
  set.weight === null ? 0 : convertWeight(set.weight, set.unit, 'kg')

/** Epley formula. */
export function estimatedMax(weight: number, reps: number): number {
  return reps <= 1 ? weight : weight * (1 + reps / 30)
}

export function ormKg(set: LoggedSet, exercise: Exercise | undefined): number {
  if (exercise?.requires.includes('bands')) return 0
  if (set.weight === null || set.reps === null || set.reps > ORM_REPS) return 0
  return estimatedMax(weightKg(set), set.reps)
}

interface Bests {
  weight: number
  orm: number
  hold: number
  sets: LoggedSet[]
}

/** The most reps done before at this weight or heavier. Bands must match exactly. */
function repsBefore(bests: Bests, kg: number, banded: boolean): number | null {
  const comparable = bests.sets.filter((set) => {
    if (set.reps === null) return false
    const other = weightKg(set)
    return banded ? Math.abs(other - kg) < EPSILON : other > kg - EPSILON
  })
  return comparable.length ? Math.max(...comparable.map((s) => s.reps!)) : null
}

/** The heaviest (or longest) set of each kind that beats everything done before. */
function recordsIn(
  sets: LoggedSet[],
  bests: Bests,
  exercise: Exercise | undefined,
): [RecordKind, LoggedSet][] {
  const banded = exercise?.requires.includes('bands') ?? false
  const found = new Map<RecordKind, { score: number; set: LoggedSet }>()
  const offer = (kind: RecordKind, score: number, set: LoggedSet) => {
    const current = found.get(kind)
    if (!current || score > current.score) found.set(kind, { score, set })
  }

  for (const set of sets) {
    const kg = weightKg(set)
    if (set.durationSeconds !== null) {
      if (set.durationSeconds > bests.hold && bests.hold > 0) {
        offer('hold', set.durationSeconds, set)
      }
      continue
    }
    if (!banded && kg > 0 && bests.weight > 0 && kg > bests.weight + EPSILON) {
      offer('weight', kg * 1000 + (set.reps ?? 0), set)
    }
    const orm = ormKg(set, exercise)
    if (orm && bests.orm > 0 && orm > bests.orm + EPSILON) offer('orm', orm, set)
    const before = repsBefore(bests, kg, banded)
    if (before !== null && set.reps !== null && set.reps > before) {
      offer('reps', kg * 1000 + set.reps, set)
    }
  }
  return [...found].map(([kind, { set }]) => [kind, set])
}

function bySession(sets: LoggedSet[]) {
  const groups = new Map<string, LoggedSet[]>()
  for (const set of sets) {
    const group = groups.get(set.sessionId)
    if (group) group.push(set)
    else groups.set(set.sessionId, [set])
  }
  return groups
}

/**
 * Records set in each workout, comparing it only with the workouts before. The first
 * time an exercise is done sets the baseline, so it isn't a record.
 */
export function findRecords(
  sessions: WorkoutSession[],
  sets: LoggedSet[],
  library: ReadonlyMap<string, Exercise>,
): Map<string, PersonalRecord[]> {
  const grouped = bySession(sets)
  const history = new Map<string, Bests>()
  const records = new Map<string, PersonalRecord[]>()

  for (const session of [...sessions].sort((a, b) =>
    a.startedAt.localeCompare(b.startedAt),
  )) {
    const byExercise = new Map<string, LoggedSet[]>()
    for (const set of grouped.get(session.id) ?? []) {
      byExercise.set(set.exerciseId, [...(byExercise.get(set.exerciseId) ?? []), set])
    }
    const found: PersonalRecord[] = []
    for (const [exerciseId, done] of byExercise) {
      const exercise = library.get(exerciseId)
      const bests = history.get(exerciseId)
      if (bests) {
        for (const [kind, set] of recordsIn(done, bests, exercise)) {
          found.push({ exerciseId, sessionId: session.id, kind, set })
        }
      }
      const next = bests ?? { weight: 0, orm: 0, hold: 0, sets: [] }
      for (const set of done) {
        next.weight = Math.max(next.weight, weightKg(set))
        next.orm = Math.max(next.orm, ormKg(set, exercise))
        next.hold = Math.max(next.hold, set.durationSeconds ?? 0)
        next.sets.push(set)
      }
      history.set(exerciseId, next)
    }
    if (found.length) records.set(session.id, found)
  }
  return records
}

export interface ExerciseBests {
  exerciseId: string
  sessions: number
  heaviest?: LoggedSet
  /** Best estimated 1-rep max, in kg, and the set behind it. */
  max?: { kg: number; set: LoggedSet }
  mostReps?: LoggedSet
  longestHold?: LoggedSet
}

const pickBest = (sets: LoggedSet[], score: (set: LoggedSet) => number) =>
  sets.reduce<LoggedSet | undefined>(
    (best, set) => (score(set) > (best ? score(best) : 0) ? set : best),
    undefined,
  )

/** Lifetime bests per exercise, most often trained first. */
export function personalBests(
  sets: LoggedSet[],
  library: ReadonlyMap<string, Exercise>,
): ExerciseBests[] {
  const byExercise = new Map<string, LoggedSet[]>()
  for (const set of sets) {
    byExercise.set(set.exerciseId, [...(byExercise.get(set.exerciseId) ?? []), set])
  }
  return [...byExercise]
    .map(([exerciseId, done]) => {
      const exercise = library.get(exerciseId)
      const banded = exercise?.requires.includes('bands') ?? false
      const top = pickBest(done, (s) => ormKg(s, exercise))
      return {
        exerciseId,
        sessions: new Set(done.map((s) => s.sessionId)).size,
        heaviest: banded
          ? undefined
          : pickBest(done, (s) => weightKg(s) * 1000 + (s.reps ?? 0)),
        max: top && { kg: ormKg(top, exercise), set: top },
        mostReps: pickBest(done, (s) => (s.reps ?? 0) * 10_000 + weightKg(s)),
        longestHold: pickBest(done, (s) => s.durationSeconds ?? 0),
      }
    })
    .sort((a, b) => b.sessions - a.sessions || a.exerciseId.localeCompare(b.exerciseId))
}
