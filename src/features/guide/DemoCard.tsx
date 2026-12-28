import type { Exercise } from '../../domain/schemas/exercise.ts'
import { DemoPlayer } from '../../ui/DemoPlayer.tsx'
import { MuscleMap } from '../../ui/MuscleMap.tsx'
import { demoFor } from './content.ts'

/**
 * The visual cue on the workout screen. Tapping it opens the full guide. Without a
 * drawing it shows the muscles worked instead.
 */
export function DemoCard({
  exercise,
  compact,
  paused,
  lowerSeconds,
  weight,
  onOpen,
}: {
  exercise: Exercise
  compact: boolean
  paused: boolean
  lowerSeconds: number
  weight?: string
  onOpen: () => void
}) {
  const demo = demoFor(exercise)
  const label = `How to do ${exercise.name}`

  if (!demo) {
    return (
      <button
        type="button"
        aria-label={label}
        className="bg-surface flex min-h-16 w-full items-center gap-3 rounded-2xl p-2 text-left"
        onClick={onOpen}
      >
        <MuscleMap
          primary={exercise.primaryMuscles}
          secondary={exercise.secondaryMuscles}
          className="h-20 shrink-0"
        />
        <span className="min-w-0">
          <span className="text-accent block font-semibold">How to do it ›</span>
          <span className="text-muted block text-sm">
            {exercise.reviewed
              ? 'Setup, steps and mistakes'
              : 'Unreviewed, so there is no drawing'}
          </span>
        </span>
      </button>
    )
  }

  const count = demo.dumbbells.length
  return (
    <button
      type="button"
      aria-label={label}
      className="bg-surface relative block w-full rounded-2xl p-1"
      onClick={onOpen}
    >
      <DemoPlayer
        demo={demo}
        lowerSeconds={lowerSeconds}
        weight={weight && count > 1 ? `${count} × ${weight}` : weight}
        paused={paused}
        className={compact ? 'h-28' : 'short:h-32 h-48'}
      />
      <span className="text-accent bg-surface/80 absolute right-2 bottom-1 rounded px-1 text-sm font-semibold">
        How to ›
      </span>
    </button>
  )
}
