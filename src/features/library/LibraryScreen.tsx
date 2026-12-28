import { useState } from 'react'
import { missingFor, capabilitiesOf } from '../../domain/equipment.ts'
import { capabilityLabels, type Capability } from '../../domain/schemas/equipment.ts'
import {
  difficultyLabels,
  muscleGroups,
  muscleLabels,
  slotLabels,
  type Exercise,
  type Muscle,
} from '../../domain/schemas/exercise.ts'
import { keysOf } from '../../domain/schemas/keys.ts'
import { Card } from '../../ui/Card.tsx'
import { Checkbox, Field } from '../../ui/Field.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { inputClass } from '../../ui/styles.ts'
import { useAppData } from '../app/appData.ts'

const muscleList = (muscles: Muscle[]) =>
  muscles.map((muscle) => muscleLabels[muscle]).join(', ')

const capabilityList = (capabilities: Capability[]) =>
  capabilities.map((c) => capabilityLabels[c]).join(', ')

function ExerciseRow({
  exercise,
  missing,
}: {
  exercise: Exercise
  missing: Capability[]
}) {
  return (
    <li>
      <details className="bg-surface rounded-2xl px-4 py-2">
        <summary className="min-h-11 cursor-pointer list-none">
          <span className="block font-semibold text-white">{exercise.name}</span>
          <span className="flex flex-wrap gap-x-3 text-sm">
            <span className="text-muted">{muscleList(exercise.primaryMuscles)}</span>
            {missing.length > 0 && (
              <span className="text-red-400">
                Needs {capabilityList(missing).toLowerCase()}
              </span>
            )}
            {!exercise.reviewed && <span className="text-amber-300">Unreviewed</span>}
          </span>
        </summary>
        <dl className="text-muted grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 py-2 text-sm">
          <dt>Movement</dt>
          <dd className="text-white">{slotLabels[exercise.slot]}</dd>
          <dt>Also works</dt>
          <dd className="text-white">{muscleList(exercise.secondaryMuscles) || '—'}</dd>
          <dt>Needs</dt>
          <dd className="text-white">
            {capabilityList(exercise.requires) || 'Bodyweight only'}
          </dd>
          {exercise.optional.length > 0 && (
            <>
              <dt>Helpful</dt>
              <dd className="text-white">{capabilityList(exercise.optional)}</dd>
            </>
          )}
          <dt>Level</dt>
          <dd className="text-white">{difficultyLabels[exercise.difficulty]}</dd>
        </dl>
        {!exercise.reviewed && (
          <p className="text-sm text-amber-300">
            Added by AI and not checked yet. Verify the movement before using it.
          </p>
        )}
        {[...exercise.cues, ...exercise.mistakes.map((m) => `Avoid: ${m}`)].map(
          (line) => (
            <p key={line} className="text-sm">
              {line}
            </p>
          ),
        )}
        {exercise.cues.length === 0 && (
          <p className="text-muted pb-1 text-sm">Form cues and demo arrive in Phase 3.</p>
        )}
      </details>
    </li>
  )
}

export function LibraryScreen() {
  const { data } = useAppData()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const [slot, setSlot] = useState('')
  const [onlyAvailable, setOnlyAvailable] = useState(false)

  const profile = data.equipmentProfiles.find(
    (p) => p.id === data.settings.activeEquipmentProfileId,
  )!
  const capabilities = capabilitiesOf(
    data.equipment.filter((item) => item.profileId === profile.id),
  )
  const search = query.trim().toLowerCase()
  const results = data.exercises
    .map((exercise) => ({ exercise, missing: missingFor(exercise, capabilities) }))
    .filter(
      ({ exercise, missing }) =>
        (!search || exercise.name.toLowerCase().includes(search)) &&
        (!slot || exercise.slot === slot) &&
        (!group ||
          muscleGroups[group].muscles.some((m) => exercise.primaryMuscles.includes(m))) &&
        (!onlyAvailable || missing.length === 0),
    )
    .sort((a, b) => a.exercise.name.localeCompare(b.exercise.name))

  return (
    <Screen title="Library">
      <input
        type="search"
        aria-label="Search exercises"
        placeholder="Search exercises"
        className={inputClass}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Muscle">
          <select
            className={inputClass}
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          >
            <option value="">All muscles</option>
            {Object.entries(muscleGroups).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Movement">
          <select
            className={inputClass}
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
          >
            <option value="">All movements</option>
            {keysOf(slotLabels).map((key) => (
              <option key={key} value={key}>
                {slotLabels[key]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Checkbox
        label={`Available with your gear (${profile.name})`}
        checked={onlyAvailable}
        onChange={setOnlyAvailable}
      />
      <p className="text-muted text-sm" role="status">
        {results.length} of {data.exercises.length} exercises
      </p>
      {results.length === 0 ? (
        <Card title="No matches">Try a different search or filter.</Card>
      ) : (
        <ul className="flex flex-col gap-2">
          {results.map(({ exercise, missing }) => (
            <ExerciseRow key={exercise.id} exercise={exercise} missing={missing} />
          ))}
        </ul>
      )}
    </Screen>
  )
}
