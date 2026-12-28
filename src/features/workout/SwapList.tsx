import { useState } from 'react'
import {
  muscleLabels,
  slotLabels,
  type Exercise,
  type MovementSlot,
} from '../../domain/schemas/exercise.ts'
import { Checkbox } from '../../ui/Field.tsx'

export function SwapList({
  slot,
  options,
  onPick,
}: {
  slot: MovementSlot
  options: Exercise[]
  onPick: (exercise: Exercise, saveToPlan: boolean) => void
}) {
  const [saveToPlan, setSaveToPlan] = useState(false)

  if (!options.length) {
    return (
      <p className="text-muted pb-2">
        Nothing else fits this movement with this equipment.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <Checkbox
        label="Also use it in my plan from now on"
        checked={saveToPlan}
        onChange={setSaveToPlan}
      />
      <ul className="flex flex-col gap-2">
        {options.map((exercise) => (
          <li key={exercise.id}>
            <button
              type="button"
              className="border-line flex min-h-16 w-full flex-col justify-center rounded-xl border px-4 py-2 text-left"
              onClick={() => onPick(exercise, saveToPlan)}
            >
              <span className="font-semibold">{exercise.name}</span>
              <span className="text-muted text-sm">
                {exercise.slot !== slot && `${slotLabels[exercise.slot]} · `}
                {exercise.primaryMuscles.map((m) => muscleLabels[m]).join(', ')}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
