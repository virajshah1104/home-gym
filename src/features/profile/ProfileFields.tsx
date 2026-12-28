import {
  cuisineLabels,
  dietPatternLabels,
  experienceLabels,
  goalLabels,
  sexLabels,
} from '../../domain/schemas/profile.ts'
import { keysOf } from '../../domain/schemas/keys.ts'
import { Chips } from '../../ui/Chips.tsx'
import { Checkbox, Field } from '../../ui/Field.tsx'
import { inputClass } from '../../ui/styles.ts'
import { changeUnits, type ProfileForm, type UpdateForm } from './profileForm.ts'

interface Props {
  form: ProfileForm
  update: UpdateForm
}

const options = <T extends string>(labels: Record<T, string>) =>
  keysOf(labels).map((value) => ({ value, label: labels[value] }))

export function UnitsFields({ form, update }: Props) {
  return (
    <>
      <Field label="Name (optional)">
        <input
          className={inputClass}
          value={form.displayName}
          maxLength={60}
          autoComplete="nickname"
          onChange={(e) => update({ displayName: e.target.value })}
        />
      </Field>
      <Chips
        label="Weight units"
        options={[
          { value: 'kg', label: 'Kilograms (kg, cm)' },
          { value: 'lb', label: 'Pounds (lb, ft)' },
        ]}
        value={form.units}
        onChange={(units) => update(changeUnits(form, units))}
      />
    </>
  )
}

function NumberInput({
  value,
  onChange,
  decimal,
}: {
  value: string
  onChange: (value: string) => void
  decimal?: boolean
}) {
  return (
    <input
      className={inputClass}
      inputMode={decimal ? 'decimal' : 'numeric'}
      value={value}
      onChange={(e) => {
        const next = e.target.value.replace(',', '.')
        if (/^\d*(\.\d*)?$/.test(next)) onChange(next)
      }}
    />
  )
}

export function BodyFields({ form, update }: Props) {
  return (
    <>
      {form.units === 'kg' ? (
        <Field label="Height (cm)">
          <NumberInput
            value={form.heightCm}
            onChange={(heightCm) => update({ heightCm })}
          />
        </Field>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Height (ft)">
            <NumberInput
              value={form.heightFeet}
              onChange={(heightFeet) => update({ heightFeet })}
            />
          </Field>
          <Field label="(in)">
            <NumberInput
              value={form.heightInches}
              onChange={(heightInches) => update({ heightInches })}
            />
          </Field>
        </div>
      )}
      <Field label={`Body weight (${form.units})`}>
        <NumberInput
          decimal
          value={form.weight}
          onChange={(weight) => update({ weight })}
        />
      </Field>
      <Field label="Birth year (optional)">
        <NumberInput
          value={form.birthYear}
          onChange={(birthYear) => update({ birthYear })}
        />
      </Field>
      <Chips
        label="Sex"
        options={options(sexLabels)}
        value={form.sex}
        onChange={(sex) => update({ sex })}
      />
    </>
  )
}

export function GoalFields({ form, update }: Props) {
  return (
    <>
      <Chips
        label="Main goal"
        options={options(goalLabels)}
        value={form.goal}
        onChange={(goal) => update({ goal })}
      />
      <Chips
        label="Strength training experience"
        options={options(experienceLabels)}
        value={form.experience}
        onChange={(experience) => update({ experience })}
      />
    </>
  )
}

export function HealthFields({ form, update }: Props) {
  return (
    <>
      <Checkbox
        label="I have a health condition, injury or limitation"
        checked={form.hasLimitations}
        onChange={(hasLimitations) => update({ hasLimitations })}
      />
      {form.hasLimitations && (
        <Field label="Notes (stay on this device, never sent to AI)">
          <textarea
            className={`${inputClass} min-h-24 py-2`}
            value={form.healthNotes}
            maxLength={1000}
            onChange={(e) => update({ healthNotes: e.target.value })}
          />
        </Field>
      )}
      <p className="text-muted text-sm">
        This app doesn’t diagnose pain or injuries. Check with a professional before
        training if you’re unsure.
      </p>
    </>
  )
}

export function ScheduleFields({ form, update }: Props) {
  return (
    <>
      <Chips
        label="Workouts per week"
        options={[1, 2, 3, 4, 5, 6].map((value) => ({ value, label: String(value) }))}
        value={form.daysPerWeek}
        onChange={(daysPerWeek) => update({ daysPerWeek })}
      />
      <Chips
        label="Time per session"
        options={[30, 45, 60, 75, 90].map((value) => ({ value, label: `${value} min` }))}
        value={form.sessionMinutes}
        onChange={(sessionMinutes) => update({ sessionMinutes })}
      />
      <Checkbox
        label="Flexible days (workouts rotate, none are tied to a weekday)"
        checked={form.flexible}
        onChange={(flexible) => update({ flexible })}
      />
    </>
  )
}

export function DietFields({ form, update }: Props) {
  return (
    <>
      <Chips
        label="Diet (optional, for nutrition later)"
        options={options(dietPatternLabels)}
        value={form.dietPattern}
        onChange={(dietPattern) => update({ dietPattern })}
      />
      <Chips
        label="Usual food"
        options={options(cuisineLabels)}
        value={form.cuisine}
        onChange={(cuisine) => update({ cuisine })}
      />
    </>
  )
}
