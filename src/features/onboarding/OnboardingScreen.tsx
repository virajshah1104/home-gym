import { useState } from 'react'
import { beginnerAbc } from '../../data/planTemplates.ts'
import { capabilitiesOf } from '../../domain/equipment.ts'
import { nowIso } from '../../domain/ids.ts'
import { generatePlan } from '../../domain/planEngine.ts'
import { equipmentKindLabels } from '../../domain/schemas/equipment.ts'
import type { UserProfile } from '../../domain/schemas/profile.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Checkbox } from '../../ui/Field.tsx'
import { Chips } from '../../ui/Chips.tsx'
import { InstallHint } from '../../ui/InstallHint.tsx'
import { UpdatePrompt } from '../../ui/UpdatePrompt.tsx'
import { useAppData } from '../app/appData.ts'
import { gymName } from '../equipment/useGyms.ts'
import {
  BodyFields,
  DietFields,
  GoalFields,
  HealthFields,
  ScheduleFields,
  UnitsFields,
} from '../profile/ProfileFields.tsx'
import { emptyForm, profileFromForm } from '../profile/profileForm.ts'
import { ImportBackupButton } from '../settings/ImportBackupButton.tsx'

const steps = [
  { title: 'Welcome', Fields: UnitsFields },
  { title: 'About your body', Fields: BodyFields },
  { title: 'Goal and experience', Fields: GoalFields },
  { title: 'Health', Fields: HealthFields },
  { title: 'Schedule', Fields: ScheduleFields },
  { title: 'Food', Fields: DietFields },
  { title: 'Equipment', Fields: undefined },
]

const defaultUnits = () => (navigator.language === 'en-US' ? 'lb' : 'kg')

export function OnboardingScreen() {
  const { store, data } = useAppData()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(() => emptyForm(defaultUnits()))
  const [profileId, setProfileId] = useState(data.settings.activeEquipmentProfileId)
  const [skipped, setSkipped] = useState<string[]>([])
  const [error, setError] = useState<string>()
  const [saving, setSaving] = useState(false)

  const { title, Fields } = steps[step]
  const last = step === steps.length - 1
  const items = data.equipment.filter((item) => item.profileId === profileId)

  const finish = async (profile: UserProfile) => {
    const now = nowIso()
    const owned = items.filter((item) => !skipped.includes(item.id))
    for (const item of items) {
      if (skipped.includes(item.id)) await store.equipment.remove(item.id)
    }
    await store.settings.save({
      ...data.settings,
      activeEquipmentProfileId: profileId,
      updatedAt: now,
    })
    await store.plans.save(
      generatePlan(beginnerAbc, {
        exercises: data.exercises,
        capabilities: capabilitiesOf(owned),
        experience: profile.experience,
        equipmentProfileId: profileId,
        previous: data.plans.find((plan) => plan.id === profileId),
        now,
      }),
    )
    // Saved last: once it exists, onboarding is done
    await store.profile.save(profile)
    void navigator.storage?.persist?.()
  }

  const next = async () => {
    const result = profileFromForm(form, null, nowIso())
    if (!result.ok) return setError(result.error)
    setError(undefined)
    if (!last) return setStep(step + 1)
    setSaving(true)
    try {
      await finish(result.profile)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 flex flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <header className="mx-auto w-full max-w-2xl px-4 pt-4">
        <p className="text-muted text-sm">
          Step {step + 1} of {steps.length}
        </p>
        <div
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={step + 1}
          className="bg-line mt-1 h-1 rounded-full"
        >
          <div
            className="bg-accent h-full rounded-full"
            style={{ width: `${((step + 1) / steps.length) * 100}%` }}
          />
        </div>
        <h1 className="mt-2 text-2xl font-bold">{title}</h1>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4">
          {step === 0 && (
            <>
              <InstallHint setup />
              <p className="text-muted">
                Set up your profile. It stays on this device, and you can change
                everything later in Settings.
              </p>
            </>
          )}
          {Fields ? (
            <Fields
              form={form}
              update={(changes) => setForm((current) => ({ ...current, ...changes }))}
            />
          ) : (
            <>
              <Chips
                label="Where will you train first?"
                options={data.equipmentProfiles.map((p) => ({
                  value: p.id,
                  label: gymName(p),
                }))}
                value={profileId}
                onChange={(id) => {
                  setProfileId(id)
                  setSkipped([])
                }}
              />
              <Card title="Untick anything you don’t have">
                {items.map((item) => (
                  <Checkbox
                    key={item.id}
                    label={
                      <>
                        {item.name}
                        <span className="text-muted block text-sm">
                          {equipmentKindLabels[item.kind]}
                        </span>
                      </>
                    }
                    checked={!skipped.includes(item.id)}
                    onChange={(checked) =>
                      setSkipped((current) =>
                        checked
                          ? current.filter((id) => id !== item.id)
                          : [...current, item.id],
                      )
                    }
                  />
                ))}
              </Card>
              <p className="text-muted text-sm">
                You can add or edit equipment any time.
              </p>
            </>
          )}
          {step === 0 && (
            <ImportBackupButton
              store={store}
              label="Restore from a backup"
              hasData={false}
            />
          )}
          {error && (
            <p role="alert" className="text-danger whitespace-pre-line">
              {error}
            </p>
          )}
        </div>
      </main>

      <UpdatePrompt />
      <footer className="border-line mx-auto flex w-full max-w-2xl gap-2 border-t p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {step > 0 && <Button onClick={() => setStep(step - 1)}>Back</Button>}
        <Button
          variant="primary"
          className="min-h-14 flex-1 text-lg"
          disabled={saving}
          onClick={() => void next()}
        >
          {last ? 'Create my plan' : 'Next'}
        </Button>
      </footer>
    </div>
  )
}
