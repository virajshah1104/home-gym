import { useState } from 'react'
import { missingFor, capabilitiesOf } from '../../domain/equipment.ts'
import { capabilityLabels, type Capability } from '../../domain/schemas/equipment.ts'
import {
  muscleGroups,
  muscleLabels,
  slotLabels,
  type Exercise,
  type Muscle,
} from '../../domain/schemas/exercise.ts'
import { keysOf } from '../../domain/schemas/keys.ts'
import { Card } from '../../ui/Card.tsx'
import { Checkbox, Field } from '../../ui/Field.tsx'
import { Icon } from '../../ui/Icon.tsx'
import { Pill } from '../../ui/Pill.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { inputClass } from '../../ui/styles.ts'
import { useAppData } from '../app/appData.ts'
import { demoFor } from '../guide/content.ts'
import { gymName } from '../equipment/useGyms.ts'
import { GuideSheet } from '../guide/GuideSheet.tsx'

const muscleList = (muscles: Muscle[]) =>
  muscles.map((muscle) => muscleLabels[muscle]).join(', ')

const capabilityList = (capabilities: Capability[]) =>
  capabilities.map((c) => capabilityLabels[c]).join(', ')

function ExerciseRow({
  exercise,
  missing,
  onOpen,
}: {
  exercise: Exercise
  missing: Capability[]
  onOpen: () => void
}) {
  return (
    <li>
      <button
        type="button"
        className="bg-surface active:bg-line flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 py-2 text-left"
        onClick={onOpen}
      >
        <span className="min-w-0 flex-1">
          <span className="text-fg block font-semibold">{exercise.name}</span>
          <span className="flex flex-wrap gap-x-3 text-sm">
            <span className="text-muted">{muscleList(exercise.primaryMuscles)}</span>
            {missing.length > 0 && (
              <span className="text-danger">
                Needs {capabilityList(missing).toLowerCase()}
              </span>
            )}
            {!exercise.reviewed && <span className="text-warn">Unreviewed</span>}
            {demoFor(exercise) && <span className="text-accent">Animated</span>}
          </span>
        </span>
        <Icon name="chevron" className="text-muted size-4" />
      </button>
    </li>
  )
}

export function LibraryScreen() {
  const { data } = useAppData()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const [slot, setSlot] = useState('')
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [openId, setOpenId] = useState<string>()

  const profile = data.equipmentProfiles.find(
    (p) => p.id === data.settings.activeEquipmentProfileId,
  )!
  const capabilities = capabilitiesOf(
    data.equipment.filter((item) => item.profileId === profile.id),
  )
  const search = query.trim().toLowerCase()
  const animated = data.exercises.filter((e) => demoFor(e)).length
  const available = data.exercises.filter(
    (e) => missingFor(e, capabilities).length === 0,
  ).length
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
      <p className="flex flex-wrap gap-2">
        <Pill>{data.exercises.length} exercises</Pill>
        <Pill tone="accent">{animated} animated</Pill>
        <Pill>{data.exercises.length - animated} guide only</Pill>
        <Pill>{available} with your gear</Pill>
      </p>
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
        label={`Available with your gear (${gymName(profile)})`}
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
            <ExerciseRow
              key={exercise.id}
              exercise={exercise}
              missing={missing}
              onOpen={() => setOpenId(exercise.id)}
            />
          ))}
        </ul>
      )}
      <GuideSheet
        exercise={data.exercises.find((e) => e.id === openId)}
        onClose={() => setOpenId(undefined)}
      />
    </Screen>
  )
}
