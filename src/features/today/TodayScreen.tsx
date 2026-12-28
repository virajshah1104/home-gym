import { Link } from 'react-router'
import { dayAt } from '../../domain/planEngine.ts'
import { nowIso } from '../../domain/ids.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Chips } from '../../ui/Chips.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { buttonClass } from '../../ui/styles.ts'
import { useAppData } from '../app/appData.ts'
import { ProfileSwitcher } from '../equipment/ProfileSwitcher.tsx'
import { SlotList } from '../plan/SlotList.tsx'
import { usePlan } from '../plan/usePlan.ts'

export function TodayScreen() {
  const { store, data } = useAppData()
  const { equipmentProfile, plan, needsReview, exerciseById, capabilities } = usePlan()
  const day = plan && dayAt(plan, data.settings.nextDayIndex)

  return (
    <Screen title="Today">
      <ProfileSwitcher />
      {needsReview && (
        <Card title="Your equipment changed">
          <p className="mb-3">Review the suggested changes before your next workout.</p>
          <Link to="/plan" className={buttonClass.secondary}>
            Review plan
          </Link>
        </Card>
      )}
      {plan && day ? (
        <>
          <Chips
            label="Up next"
            options={plan.days.map((d, index) => ({ value: index, label: d.name }))}
            value={data.settings.nextDayIndex % plan.days.length}
            onChange={(nextDayIndex) =>
              void store.settings.save({
                ...data.settings,
                nextDayIndex,
                updatedAt: nowIso(),
              })
            }
          />
          <Card title={day.name}>
            <SlotList
              slots={day.slots}
              pins={plan.pins}
              exerciseById={exerciseById}
              capabilities={capabilities}
            />
          </Card>
          <Button variant="primary" disabled className="min-h-14 text-lg">
            Start workout
          </Button>
          <p className="text-muted text-center text-sm">
            Logging sets arrives in Phase 2.
          </p>
        </>
      ) : (
        <Card title={`No plan for ${equipmentProfile.name} yet`}>
          <p className="mb-3">Build one from the equipment in this profile.</p>
          <Link to="/plan" className={buttonClass.primary}>
            Preview plan
          </Link>
        </Card>
      )}
    </Screen>
  )
}
