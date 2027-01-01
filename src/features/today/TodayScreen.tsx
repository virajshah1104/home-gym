import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { dayAt } from '../../domain/planEngine.ts'
import { newId, nowIso } from '../../domain/ids.ts'
import type { PlanDay } from '../../domain/schemas/plan.ts'
import { startSession, type ActiveWorkout } from '../../domain/workout.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Chips } from '../../ui/Chips.tsx'
import { Icon } from '../../ui/Icon.tsx'
import { InstallHint } from '../../ui/InstallHint.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { buttonClass } from '../../ui/styles.ts'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'
import { DaySummary } from '../plan/DaySummary.tsx'
import { SlotList } from '../plan/SlotList.tsx'
import { usePlan } from '../plan/usePlan.ts'
import { TodayMeals } from '../food/TodayMeals.tsx'
import { BackupReminder } from './BackupReminder.tsx'
import { TodayHero } from './TodayHero.tsx'

const message = (reason: unknown) =>
  reason instanceof Error ? reason.message : String(reason)

export function TodayScreen() {
  const { store, data } = useAppData()
  const navigate = useNavigate()
  const { equipmentProfile, plan, needsReview, exerciseById, capabilities } = usePlan()
  const [error, setError] = useState<string>()
  const day = plan && dayAt(plan, data.settings.nextDayIndex)

  const start = async (planDay: PlanDay) => {
    try {
      await store.startWorkout(
        startSession({
          id: newId(),
          day: planDay,
          equipmentProfileId: equipmentProfile.id,
          now: nowIso(),
        }),
      )
      await navigate('/workout')
    } catch (reason) {
      setError(message(reason))
    }
  }

  if (data.workout) {
    return (
      <Screen title="Today">
        <TodayHero />
        <InProgress workout={data.workout} />
        <TodayMeals />
      </Screen>
    )
  }

  return (
    <Screen title="Today">
      <TodayHero />
      <InstallHint />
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
            <DaySummary day={day} exerciseById={exerciseById} />
            <Button
              variant="primary"
              className="min-h-14 w-full text-lg"
              disabled={day.slots.every((slot) => !slot.exerciseId)}
              onClick={() => void start(day)}
            >
              <Icon name="play" />
              Start workout
            </Button>
            {error && (
              <p role="alert" className="text-danger pt-2">
                {error}
              </p>
            )}
            <SlotList
              slots={day.slots}
              pins={plan.pins}
              exerciseById={exerciseById}
              capabilities={capabilities}
            />
          </Card>
        </>
      ) : (
        <Card title={`No plan for ${equipmentProfile.name} yet`}>
          <p className="mb-3">Build one from the equipment in this profile.</p>
          <Link to="/plan" className={buttonClass.primary}>
            Preview plan
          </Link>
        </Card>
      )}
      <BackupReminder />
      <TodayMeals />
    </Screen>
  )
}

function InProgress({ workout: { session, sets } }: { workout: ActiveWorkout }) {
  const { store } = useAppData()
  const toast = useToast()
  const [error, setError] = useState<string>()

  const discard = async () => {
    if (!window.confirm('Discard this workout? Its sets won’t count.')) return
    try {
      await store.discardWorkout(session.id, nowIso())
      toast('Workout discarded')
    } catch (reason) {
      setError(message(reason))
    }
  }

  const started = new Date(session.startedAt).toLocaleString(undefined, {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })

  return (
    <Card title={`${session.dayName} in progress`}>
      <p className="mb-3">
        Started {started} · {sets.length} {sets.length === 1 ? 'set' : 'sets'} logged
      </p>
      <div className="flex flex-col gap-2">
        <Link to="/workout" className={`${buttonClass.primary} min-h-14 text-lg`}>
          Resume workout
        </Link>
        <Button variant="danger" onClick={() => void discard()}>
          Discard
        </Button>
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
      </div>
    </Card>
  )
}
