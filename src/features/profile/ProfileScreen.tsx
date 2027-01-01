import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { weighInFromEdit, withLatestWeight } from '../../domain/bodyWeight.ts'
import { localDate } from '../../domain/dates.ts'
import { nowIso } from '../../domain/ids.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'
import {
  BodyFields,
  DietFields,
  GoalFields,
  HealthFields,
  ScheduleFields,
  UnitsFields,
} from './ProfileFields.tsx'
import { emptyForm, formFromProfile, profileFromForm } from './profileForm.ts'

const sections = [
  ['About you', UnitsFields],
  ['Body', BodyFields],
  ['Goal', GoalFields],
  ['Health', HealthFields],
  ['Schedule', ScheduleFields],
  ['Diet', DietFields],
] as const

export function ProfileScreen() {
  const { store, data } = useAppData()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/settings'
  const current = data.profile && withLatestWeight(data.profile, data.bodyWeights)
  const [form, setForm] = useState(() =>
    current ? formFromProfile(current) : emptyForm('kg'),
  )
  const [error, setError] = useState<string>()

  const toast = useToast()

  const save = async () => {
    const now = nowIso()
    const result = profileFromForm(form, current, now)
    if (!result.ok) return setError(result.error)
    try {
      await store.profile.save(result.profile)
      const weighIn =
        current &&
        weighInFromEdit(
          current,
          result.profile,
          data.bodyWeights,
          localDate(new Date()),
          now,
        )
      if (weighIn) await store.bodyWeights.save(weighIn)
      toast('Profile saved')
      void navigate(from)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  return (
    <Screen
      title="Your profile"
      back={{ to: from, label: from === '/food' ? 'Food' : 'Settings' }}
    >
      {sections.map(([title, Fields]) => (
        <Card key={title} title={title}>
          <div className="flex flex-col gap-4 pt-2">
            <Fields
              form={form}
              update={(changes) => setForm((current) => ({ ...current, ...changes }))}
            />
          </div>
        </Card>
      ))}
      {error && (
        <p role="alert" className="text-danger whitespace-pre-line">
          {error}
        </p>
      )}
      <Button variant="primary" onClick={() => void save()}>
        Save profile
      </Button>
    </Screen>
  )
}
