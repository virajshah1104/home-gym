import { missingFor } from '../../domain/equipment.ts'
import { capabilityLabels, type Capability } from '../../domain/schemas/equipment.ts'
import { slotLabels, type Exercise } from '../../domain/schemas/exercise.ts'
import type { Plan, ResolvedSlot } from '../../domain/schemas/plan.ts'

function prescriptionText(slot: ResolvedSlot, exercise: Exercise | undefined) {
  const { sets, reps, holdSeconds, restSeconds, lowerSeconds } = slot.prescription
  const timed = exercise?.tracking === 'duration'
  const work = timed ? `${holdSeconds} s` : `${reps[0]}–${reps[1]} reps`
  const side = exercise?.perSide ? ' per side' : ''
  const tempo = !timed && lowerSeconds ? ` · lower for ${lowerSeconds} s` : ''
  return `${sets} × ${work}${side}${tempo} · rest ${restSeconds} s`
}

export function SlotList({
  slots,
  pins,
  exerciseById,
  capabilities,
}: {
  slots: ResolvedSlot[]
  pins: Plan['pins']
  exerciseById: Map<string, Exercise>
  capabilities: ReadonlySet<Capability>
}) {
  return (
    <ol className="divide-line flex flex-col divide-y">
      {slots.map((slot) => {
        const exercise = slot.exerciseId ? exerciseById.get(slot.exerciseId) : undefined
        const missing = exercise ? missingFor(exercise, capabilities) : []
        return (
          <li key={slot.id} className="py-3">
            <p className="text-muted text-xs font-semibold tracking-wide uppercase">
              {slot.label}
            </p>
            <p className="text-lg font-semibold text-white">
              {exercise?.name ?? 'Nothing fits your equipment'}
            </p>
            {exercise && (
              <p className="text-muted text-sm">{prescriptionText(slot, exercise)}</p>
            )}
            <p className="mt-1 flex flex-wrap gap-2 text-xs">
              {exercise && exercise.slot !== slot.slot && (
                <span className="text-amber-300">
                  Substitute: {slotLabels[exercise.slot].toLowerCase()}
                </span>
              )}
              {missing.length > 0 && (
                <span className="text-red-400">
                  Needs {missing.map((c) => capabilityLabels[c].toLowerCase()).join(', ')}
                </span>
              )}
              {pins[slot.id] === slot.exerciseId && slot.exerciseId && (
                <span className="text-accent">Your choice</span>
              )}
              {exercise && !exercise.reviewed && (
                <span className="text-amber-300">Unreviewed</span>
              )}
            </p>
          </li>
        )
      })}
    </ol>
  )
}
