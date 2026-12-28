import { diffPlans } from '../../domain/planEngine.ts'
import type { Exercise } from '../../domain/schemas/exercise.ts'
import type { Plan } from '../../domain/schemas/plan.ts'
import { Button } from '../../ui/Button.tsx'

export function PlanPreview({
  current,
  next,
  exerciseById,
  onApply,
  onCancel,
  cancelLabel = 'Cancel',
}: {
  current: Plan
  next: Plan
  exerciseById: Map<string, Exercise>
  onApply: () => void
  onCancel: () => void
  cancelLabel?: string
}) {
  const changes = diffPlans(current, next)
  const changed =
    changes.length > 0 ||
    Object.keys(current.pins).length !== Object.keys(next.pins).length
  const name = (id: string | null) => (id && exerciseById.get(id)?.name) || 'nothing'

  return (
    <div className="flex flex-col gap-3">
      {!changed && <p>Your plan is already up to date.</p>}
      {changed && changes.length === 0 && (
        <p>Clears your saved choices. The exercises stay the same.</p>
      )}
      {changes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {changes.map((change) => (
            <li key={change.slotId}>
              <p className="text-sm">
                {change.dayName} · {change.label}
              </p>
              <p className="text-white">
                <s className="text-muted">{name(change.from)}</s> →{' '}
                <strong>{name(change.to)}</strong>
              </p>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        {changed && (
          <Button variant="primary" onClick={onApply}>
            Update plan
          </Button>
        )}
        <Button onClick={onCancel}>{changed ? cancelLabel : 'Close'}</Button>
      </div>
    </div>
  )
}
