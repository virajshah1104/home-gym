import { useState, type FormEvent } from 'react'
import { nowIso } from '../../domain/ids.ts'
import { capabilityLabels } from '../../domain/schemas/equipment.ts'
import {
  difficultyLabels,
  muscleLabels,
  slotLabels,
  type Exercise,
} from '../../domain/schemas/exercise.ts'
import { keysOf } from '../../domain/schemas/keys.ts'
import { Button } from '../../ui/Button.tsx'
import { Chips, MultiChips } from '../../ui/Chips.tsx'
import { Checkbox, Field } from '../../ui/Field.tsx'
import { inputClass } from '../../ui/styles.ts'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'
import { exerciseFromForm, formFromExercise, type ExerciseForm } from './exerciseForm.ts'

const options = <T extends string>(labels: Record<T, string>) =>
  keysOf(labels).map((value) => ({ value, label: labels[value] }))

export function CustomExerciseForm({
  exercise,
  onSaved,
}: {
  /** The one being edited, or undefined for a new one. */
  exercise?: Exercise
  onSaved: () => void
}) {
  const { store } = useAppData()
  const toast = useToast()
  const [form, setForm] = useState(() => formFromExercise(exercise))
  const [error, setError] = useState<string>()
  const update = (changes: Partial<ExerciseForm>) =>
    setForm((current) => ({ ...current, ...changes }))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const result = exerciseFromForm(form, exercise, nowIso())
    if (!result.ok) return setError(result.error)
    try {
      await store.exercises.save(result.exercise)
      toast(exercise ? 'Exercise saved' : 'Exercise added')
      onSaved()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => void submit(e)}>
      <Field label="Name">
        <input
          className={inputClass}
          value={form.name}
          maxLength={80}
          onChange={(e) => update({ name: e.target.value })}
        />
      </Field>
      <Field label="Movement" hint="Used to offer it as a swap in your plan">
        <select
          className={inputClass}
          value={form.slot}
          onChange={(e) => update({ slot: e.target.value as ExerciseForm['slot'] })}
        >
          {options(slotLabels).map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <MultiChips
        label="Main muscles"
        options={muscleLabels}
        values={form.primaryMuscles}
        onChange={(primaryMuscles) => update({ primaryMuscles })}
      />
      <MultiChips
        label="Also working (optional)"
        options={muscleLabels}
        values={form.secondaryMuscles}
        onChange={(secondaryMuscles) => update({ secondaryMuscles })}
      />
      <MultiChips
        label="Equipment needed (none means bodyweight)"
        options={capabilityLabels}
        values={form.requires}
        onChange={(requires) => update({ requires })}
      />
      <Chips
        label="Counted in"
        options={[
          { value: 'reps', label: 'Reps' },
          { value: 'duration', label: 'Seconds held' },
        ]}
        value={form.tracking}
        onChange={(tracking) => update({ tracking })}
      />
      <Checkbox
        label="One side at a time"
        checked={form.perSide}
        onChange={(perSide) => update({ perSide })}
      />
      <Chips
        label="Difficulty"
        options={options(difficultyLabels)}
        value={form.difficulty}
        onChange={(difficulty) => update({ difficulty })}
      />
      <Field label="How to do it (one step per line)">
        <textarea
          className={`${inputClass} min-h-28 py-2`}
          value={form.cues}
          onChange={(e) => update({ cues: e.target.value })}
        />
      </Field>
      <Field label="Common mistakes (one per line, optional)">
        <textarea
          className={`${inputClass} min-h-20 py-2`}
          value={form.mistakes}
          onChange={(e) => update({ mistakes: e.target.value })}
        />
      </Field>
      {error && (
        <p role="alert" className="text-danger whitespace-pre-line">
          {error}
        </p>
      )}
      <Button type="submit" variant="primary" className="min-h-14">
        {exercise ? 'Save changes' : 'Add exercise'}
      </Button>
    </form>
  )
}
