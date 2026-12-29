import { useState } from 'react'
import { dayAt } from '../../domain/planEngine.ts'
import type { Plan } from '../../domain/schemas/plan.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'
import { ProfileSwitcher } from '../equipment/ProfileSwitcher.tsx'
import { DaySummary } from './DaySummary.tsx'
import { PlanPreview } from './PlanPreview.tsx'
import { SlotList } from './SlotList.tsx'
import { usePlan } from './usePlan.ts'

export function PlanScreen() {
  const { data } = useAppData()
  const { equipmentProfile, ...state } = usePlan()
  const { plan, needsReview, exerciseById, capabilities } = state
  // A preview is tied to the profile it was built for, so switching drops it
  const [preview, setPreview] = useState<Plan>()
  const shownPreview = preview?.id === equipmentProfile.id ? preview : undefined

  const toast = useToast()

  const apply = async (next: Plan) => {
    await state.save(next)
    setPreview(undefined)
    toast('Plan updated')
  }

  if (!plan) {
    const proposed = state.build()
    return (
      <Screen title="Plan">
        <ProfileSwitcher />
        <Card title={`No plan for ${equipmentProfile.name} yet`}>
          <p className="mb-3">Here’s what it would look like with this equipment.</p>
          <Button variant="primary" onClick={() => void apply(proposed)}>
            Use this plan
          </Button>
        </Card>
        {proposed.days.map((day) => (
          <Card key={day.id} title={day.name}>
            <DaySummary day={day} exerciseById={exerciseById} />
            <SlotList
              slots={day.slots}
              pins={{}}
              exerciseById={exerciseById}
              capabilities={capabilities}
            />
          </Card>
        ))}
      </Screen>
    )
  }

  const nextDay = dayAt(plan, data.settings.nextDayIndex)

  return (
    <Screen title="Plan">
      <ProfileSwitcher />
      {needsReview && !shownPreview && (
        <Card title="Your equipment changed">
          <PlanPreview
            current={plan}
            next={state.build()}
            exerciseById={exerciseById}
            onApply={() => void apply(state.build())}
            onCancel={() => void state.keepCurrent()?.then(() => toast('Kept your plan'))}
            cancelLabel="Keep current"
          />
        </Card>
      )}
      <p className="text-muted text-sm">
        Workouts rotate A → B → C on whichever days you train.
      </p>
      {plan.days.map((day) => (
        <Card
          key={day.id}
          title={day.id === nextDay.id ? `${day.name} · Next` : day.name}
        >
          <DaySummary day={day} exerciseById={exerciseById} />
          <SlotList
            slots={day.slots}
            pins={plan.pins}
            exerciseById={exerciseById}
            capabilities={capabilities}
          />
        </Card>
      ))}
      {shownPreview ? (
        <Card title="Preview">
          <PlanPreview
            current={plan}
            next={shownPreview}
            exerciseById={exerciseById}
            onApply={() => void apply(shownPreview)}
            onCancel={() => setPreview(undefined)}
          />
        </Card>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setPreview(state.build())}>Preview new plan</Button>
          {Object.keys(plan.pins).length > 0 && (
            <Button onClick={() => setPreview(state.build({ resetPins: true }))}>
              Reset my choices
            </Button>
          )}
        </div>
      )}
    </Screen>
  )
}
