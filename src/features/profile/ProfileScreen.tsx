import { useState } from 'react'
import { useNavigate } from 'react-router'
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
  const [form, setForm] = useState(() =>
    data.profile ? formFromProfile(data.profile) : emptyForm('kg'),
  )
  const [error, setError] = useState<string>()

  const toast = useToast()

  const save = async () => {
    const result = profileFromForm(form, data.profile, nowIso())
    if (!result.ok) return setError(result.error)
    await store.profile.save(result.profile)
    toast('Profile saved')
    void navigate('/settings')
  }

  return (
    <Screen title="Your profile" back={{ to: '/settings', label: 'Settings' }}>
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
