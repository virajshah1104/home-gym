import { estimateMinutes, muscleGroupsFor, setCount } from '../../domain/stats.ts'
import type { Exercise } from '../../domain/schemas/exercise.ts'
import type { PlanDay } from '../../domain/schemas/plan.ts'
import { Icon } from '../../ui/Icon.tsx'
import { Pill } from '../../ui/Pill.tsx'

/** How long a workout day takes and what it covers. */
export function DaySummary({
  day,
  exerciseById,
}: {
  day: PlanDay
  exerciseById: Map<string, Exercise>
}) {
  const exercises = day.slots.filter((slot) => slot.exerciseId).length
  const minutes = estimateMinutes(day.slots, exerciseById)
  const muscles = muscleGroupsFor(day.slots, exerciseById)

  return (
    <div className="mt-1 mb-2 flex flex-col gap-2">
      <p className="flex flex-wrap gap-2">
        <Pill tone="accent">
          <Icon name="clock" className="size-3.5" />~{minutes} min
        </Pill>
        <Pill>{exercises} exercises</Pill>
        <Pill>{setCount(day.slots)} sets</Pill>
      </p>
      {muscles.length > 0 && <p className="text-sm">Works {muscles.join(' · ')}</p>}
    </div>
  )
}
