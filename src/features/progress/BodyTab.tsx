import { useState, type FormEvent } from 'react'
import { formatDate, localDate } from '../../domain/dates.ts'
import { nowIso } from '../../domain/ids.ts'
import { formatWeight, toUnit } from '../../domain/units.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { LineChart } from '../../ui/Charts.tsx'
import { useCurrentHour } from '../../ui/environment.ts'
import { Field } from '../../ui/Field.tsx'
import { inputClass } from '../../ui/styles.ts'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'

export function BodyTab() {
  const { store, data } = useAppData()
  const toast = useToast()
  const units = data.profile?.units ?? 'lb'
  const today = localDate(useCurrentHour())
  const [picked, setPicked] = useState<string>()
  const date = picked ?? today
  const [value, setValue] = useState('')
  const [error, setError] = useState<string>()
  const entries = data.bodyWeights
  const points = entries.map((entry) => ({
    label: formatDate(entry.date),
    value: toUnit(entry.weight, units),
  }))
  const change =
    points.length > 1
      ? Math.round((points[points.length - 1].value - points[0].value) * 10) / 10
      : undefined

  const save = async (event: FormEvent) => {
    event.preventDefault()
    const weight = Number(value)
    if (!date || date > today) return setError('Pick today or an earlier date.')
    if (!(weight > 20 && weight < 700)) return setError('Enter your body weight.')
    const id = `bw-${date}`
    const now = nowIso()
    const existing = entries.find((entry) => entry.id === id)
    try {
      await store.bodyWeights.save({
        id,
        date,
        weight: { value: weight, unit: units },
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      })
      setValue('')
      setPicked(undefined)
      setError(undefined)
      toast('Weight logged')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  const remove = async (id: string, label: string) => {
    if (!window.confirm(`Remove the weigh-in from ${label}?`)) return
    await store.bodyWeights.remove(id)
    toast('Weigh-in removed')
  }

  return (
    <>
      <Card title="Log body weight">
        <form className="flex flex-col gap-3" onSubmit={(e) => void save(e)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date">
              <input
                type="date"
                className={`${inputClass} w-full appearance-none`}
                value={date}
                max={today}
                onChange={(e) => setPicked(e.target.value)}
              />
            </Field>
            <Field label={`Weight (${units})`}>
              <input
                className={`${inputClass} w-full`}
                inputMode="decimal"
                value={value}
                onChange={(e) => {
                  const next = e.target.value.replace(',', '.')
                  if (/^\d*(\.\d*)?$/.test(next)) setValue(next)
                }}
              />
            </Field>
          </div>
          <Button type="submit" variant="primary" disabled={!value}>
            Save
          </Button>
          {error && (
            <p role="alert" className="text-danger">
              {error}
            </p>
          )}
          <p className="text-sm">
            Weigh in at the same time of day, such as after waking. Day to day changes are
            mostly water.
          </p>
        </form>
      </Card>
      {entries.length > 0 && (
        <Card title="Trend">
          {change !== undefined && (
            <p className="mb-3 text-sm">
              {change === 0
                ? 'No change'
                : `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)} ${units}`}{' '}
              since {points[0].label}.
            </p>
          )}
          <LineChart label="Body weight" unit={units} points={points} />
          <ul className="divide-line mt-3 divide-y">
            {[...entries]
              .reverse()
              .slice(0, 14)
              .map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3">
                  <span>{formatDate(entry.date)}</span>
                  <span className="text-fg ml-auto font-semibold tabular-nums">
                    {formatWeight(entry.weight, units)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove weigh-in from ${formatDate(entry.date)}`}
                    className="text-muted min-h-11 min-w-11"
                    onClick={() => void remove(entry.id, formatDate(entry.date))}
                  >
                    ✕
                  </button>
                </li>
              ))}
          </ul>
        </Card>
      )}
    </>
  )
}
