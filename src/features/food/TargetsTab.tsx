import { useState, type FormEvent } from 'react'
import { nowIso } from '../../domain/ids.ts'
import { targetsSchema, type Macros } from '../../domain/schemas/nutrition.ts'
import { dietPatternLabels, goalLabels } from '../../domain/schemas/profile.ts'
import { formatWeight } from '../../domain/units.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Checkbox, Field } from '../../ui/Field.tsx'
import { inputClass } from '../../ui/styles.ts'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'
import { macroLine } from './MacroBars.tsx'
import { useNutrition } from './useNutrition.ts'

const fields = [
  ['calories', 'Calories (kcal)'],
  ['protein', 'Protein (g)'],
  ['carbs', 'Carbs (g)'],
  ['fat', 'Fat (g)'],
] as const

const toText = (targets: Macros | null) =>
  Object.fromEntries(
    fields.map(([key]) => [key, targets ? String(targets[key]) : '']),
  ) as Record<keyof Macros, string>

export function TargetsTab() {
  const { store, data } = useAppData()
  const { weightKg, suggested, targets } = useNutrition()
  const toast = useToast()
  const { profile, nutrition } = data
  const units = profile?.units ?? 'lb'
  const custom = Boolean(nutrition?.targets)

  const saveTargets = async (next: Macros | null, message: string) => {
    const now = nowIso()
    await store.nutrition.save({
      id: 'nutrition',
      targets: next,
      createdAt: nutrition?.createdAt ?? now,
      updatedAt: now,
    })
    toast(message)
  }

  const setEggs = async (eggs: boolean) => {
    if (!profile) return
    await store.profile.save({
      ...profile,
      diet: {
        pattern: eggs ? 'eggetarian' : 'vegetarian',
        cuisine: profile.diet?.cuisine ?? 'indian',
      },
      updatedAt: nowIso(),
    })
    toast(eggs ? 'Eggs included' : 'Eggs left out')
  }

  const pattern = profile?.diet?.pattern ?? 'no_preference'

  return (
    <>
      <Card title="Food preferences">
        <p className="mb-2">Meals are vegetarian Indian food.</p>
        {pattern === 'vegan' ? (
          <p>
            Your profile says vegan, so eggs and dairy are left out. Change that in
            Settings › Profile.
          </p>
        ) : (
          <Checkbox
            label="Include eggs"
            checked={pattern === 'eggetarian' || pattern === 'non_vegetarian'}
            onChange={(eggs) => void setEggs(eggs)}
          />
        )}
        <p className="text-sm">Diet in your profile: {dietPatternLabels[pattern]}</p>
      </Card>

      <Card title={custom ? 'Your targets' : 'Daily targets'}>
        {targets && <p className="text-fg font-semibold">{macroLine(targets)}</p>}
        {suggested && weightKg ? (
          <p className="pt-1 text-sm">
            {custom && <>Suggested: {macroLine(suggested)}. </>}
            Estimated from {formatWeight({ value: weightKg, unit: 'kg' }, units)}, your
            height, age, training days and goal ({goalLabels[profile!.goal].toLowerCase()}
            ). Adjust after two or three weeks if your weight isn’t moving as you want.
          </p>
        ) : (
          <p className="text-sm">Add your body weight to get a suggestion.</p>
        )}
        {profile?.health.hasLimitations && (
          <p className="text-warn pt-2 text-sm">
            You noted a health condition. Check these with a professional.
          </p>
        )}
      </Card>

      <TargetForm
        // Fresh fields whenever the targets in use change
        key={`${custom}-${macroLine(targets ?? { calories: 0, protein: 0, carbs: 0, fat: 0 })}`}
        initial={toText(targets)}
        custom={custom}
        onSave={(next) => void saveTargets(next, 'Targets saved')}
        onReset={() => void saveTargets(null, 'Using suggested targets')}
      />
      <p className="text-muted text-sm">
        These are general estimates, not medical or dietetic advice.
      </p>
    </>
  )
}

function TargetForm({
  initial,
  custom,
  onSave,
  onReset,
}: {
  initial: Record<keyof Macros, string>
  custom: boolean
  onSave: (targets: Macros) => void
  onReset: () => void
}) {
  const [values, setValues] = useState(initial)
  const [error, setError] = useState<string>()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const parsed = targetsSchema.safeParse(
      Object.fromEntries(fields.map(([key]) => [key, Number(values[key] || NaN)])),
    )
    if (!parsed.success) {
      return setError(
        'Use whole numbers: 1000–6000 kcal, 20–400 g protein, up to 1000 g carbs and 10–300 g fat.',
      )
    }
    setError(undefined)
    onSave(parsed.data)
  }

  return (
    <Card title="Set your own">
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <div className="grid grid-cols-2 gap-3">
          {fields.map(([key, label]) => (
            <Field key={key} label={label}>
              <input
                className={`${inputClass} w-full`}
                inputMode="numeric"
                value={values[key]}
                onChange={(e) =>
                  /^\d*$/.test(e.target.value) &&
                  setValues({ ...values, [key]: e.target.value })
                }
              />
            </Field>
          ))}
        </div>
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary">
            Save targets
          </Button>
          {custom && <Button onClick={onReset}>Use suggested</Button>}
        </div>
      </form>
    </Card>
  )
}
