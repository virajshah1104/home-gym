import { useState } from 'react'
import { Card } from '../../ui/Card.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { useAppData } from '../app/appData.ts'
import { ActiveWorkoutView } from './ActiveWorkoutView.tsx'
import { SummaryView, type FinishedWorkout } from './SummaryView.tsx'

export function WorkoutScreen() {
  const { data } = useAppData()
  const [finished, setFinished] = useState<FinishedWorkout>()

  if (finished) return <SummaryView summary={finished} />
  if (!data.workout) {
    return (
      <div className="fixed top-0 right-(--music-right) bottom-(--music-bottom) left-0 flex flex-col">
        <Screen title="Workout" back={{ to: '/', label: 'Today' }}>
          <Card title="No workout in progress">Start one from Today.</Card>
        </Screen>
      </div>
    )
  }
  return (
    <ActiveWorkoutView
      key={data.workout.session.id}
      workout={data.workout}
      onFinished={setFinished}
    />
  )
}
