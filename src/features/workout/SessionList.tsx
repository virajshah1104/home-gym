import type { Exercise } from '../../domain/schemas/exercise.ts'
import type { LoggedSet, WorkoutSession } from '../../domain/schemas/workout.ts'
import { setsInSlot } from '../../domain/workout.ts'
import { Button } from '../../ui/Button.tsx'

/** The whole workout: what's done, what's left, and a way to jump anywhere. */
export function SessionList({
  session,
  sets,
  currentIndex,
  exerciseById,
  onSelect,
  onFinish,
  onDiscard,
}: {
  session: WorkoutSession
  sets: LoggedSet[]
  currentIndex: number
  exerciseById: Map<string, Exercise>
  onSelect: (index: number) => void
  onFinish: () => void
  onDiscard: () => void
}) {
  return (
    <>
      <ol className="flex flex-col gap-2">
        {session.exercises.map((item, index) => {
          const done = setsInSlot(sets, item.slotId).length
          const complete = done >= item.prescription.sets
          return (
            <li key={item.slotId}>
              <button
                type="button"
                aria-current={index === currentIndex || undefined}
                className={`flex min-h-16 w-full items-center gap-3 rounded-xl border px-4 py-2 text-left ${
                  index === currentIndex ? 'border-accent' : 'border-line'
                }`}
                onClick={() => onSelect(index)}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {exerciseById.get(item.exerciseId)?.name ?? 'Removed exercise'}
                  </span>
                  <span className="text-muted block text-sm">{item.label}</span>
                </span>
                <span
                  className={`shrink-0 text-lg font-bold tabular-nums ${complete ? 'text-accent' : 'text-muted'}`}
                >
                  {complete && '✓ '}
                  {Math.min(done, item.prescription.sets)}/{item.prescription.sets}
                  {done > item.prescription.sets && ` +${done - item.prescription.sets}`}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="mt-4 flex flex-col gap-2">
        <Button variant="primary" disabled={!sets.length} onClick={onFinish}>
          Finish workout
        </Button>
        <Button variant="danger" onClick={onDiscard}>
          Discard workout
        </Button>
      </div>
    </>
  )
}
