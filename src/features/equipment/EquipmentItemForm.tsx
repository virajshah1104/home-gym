import { useState } from 'react'
import { nowIso } from '../../domain/ids.ts'
import {
  benchPositionLabels,
  capabilityLabels,
  equipmentKindLabels,
  type EquipmentItem,
} from '../../domain/schemas/equipment.ts'
import { keysOf } from '../../domain/schemas/keys.ts'
import { weightUnits, type WeightUnit } from '../../domain/units.ts'
import { Button } from '../../ui/Button.tsx'
import { MultiChips } from '../../ui/Chips.tsx'
import { Checkbox, Field } from '../../ui/Field.tsx'
import { inputClass } from '../../ui/styles.ts'
import { formFromItem, itemFromForm, type EquipmentForm } from './equipmentForm.ts'

const decimal = (value: string) => value.replace(',', '.').replace(/[^\d.]/g, '')

function UnitSelect({
  value,
  onChange,
}: {
  value: WeightUnit
  onChange: (unit: WeightUnit) => void
}) {
  return (
    <select
      aria-label="Unit"
      className={`${inputClass} w-18 shrink-0`}
      value={value}
      onChange={(e) => onChange(e.target.value as WeightUnit)}
    >
      {weightUnits.map((unit) => (
        <option key={unit}>{unit}</option>
      ))}
    </select>
  )
}

function replaceAt<T>(list: T[], index: number, changes: Partial<T>): T[] {
  return list.map((entry, i) => (i === index ? { ...entry, ...changes } : entry))
}

export function EquipmentItemForm({
  item,
  profileId,
  defaultUnit,
  onSave,
  onCancel,
}: {
  item?: EquipmentItem
  profileId: string
  defaultUnit: WeightUnit
  onSave: (item: EquipmentItem) => Promise<void>
  onCancel: () => void
}) {
  const [form, setForm] = useState(() => formFromItem(item))
  const [error, setError] = useState<string>()
  const update = (changes: Partial<EquipmentForm>) =>
    setForm((current) => ({ ...current, ...changes }))

  const submit = async () => {
    const result = itemFromForm(form, item, profileId, nowIso())
    if (!result.ok) return setError(result.error)
    await onSave(result.item)
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <Field label="Type">
        <select
          className={inputClass}
          value={form.kind}
          disabled={item !== undefined}
          onChange={(e) => update({ kind: e.target.value as EquipmentForm['kind'] })}
        >
          {keysOf(equipmentKindLabels).map((kind) => (
            <option key={kind} value={kind}>
              {equipmentKindLabels[kind]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Name">
        <input
          className={inputClass}
          value={form.name}
          maxLength={120}
          required
          onChange={(e) => update({ name: e.target.value })}
        />
      </Field>

      {form.kind === 'dumbbells' && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-white">Weights you own</legend>
          <div className="@container flex flex-col gap-2">
            {form.weights.map((weight, index) => (
              // On very narrow screens, pair/single moves to a second line
              <div
                key={index}
                className="border-line grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2 border-b pb-2 @2xs:flex @2xs:border-0 @2xs:pb-0"
              >
                <input
                  aria-label="Weight"
                  inputMode="decimal"
                  className={`${inputClass} flex-1`}
                  value={weight.value}
                  onChange={(e) =>
                    update({
                      weights: replaceAt(form.weights, index, {
                        value: decimal(e.target.value),
                      }),
                    })
                  }
                />
                <UnitSelect
                  value={weight.unit}
                  onChange={(unit) =>
                    update({ weights: replaceAt(form.weights, index, { unit }) })
                  }
                />
                <select
                  aria-label="Pair or single"
                  className={`${inputClass} order-last col-span-3 shrink-0 @2xs:order-none @2xs:w-24`}
                  value={weight.count}
                  onChange={(e) =>
                    update({
                      weights: replaceAt(form.weights, index, {
                        count: Number(e.target.value),
                      }),
                    })
                  }
                >
                  <option value={2}>Pair</option>
                  <option value={1}>Single</option>
                  {weight.count > 2 && (
                    <option value={weight.count}>×{weight.count}</option>
                  )}
                </select>
                <Button
                  variant="danger"
                  aria-label={`Remove ${weight.value || 'new'} ${weight.unit} weight`}
                  onClick={() =>
                    update({ weights: form.weights.filter((_, i) => i !== index) })
                  }
                >
                  ×
                </Button>
              </div>
            ))}
          </div>
          <Button
            onClick={() =>
              update({
                weights: [...form.weights, { value: '', unit: defaultUnit, count: 2 }],
              })
            }
          >
            Add weight
          </Button>
        </fieldset>
      )}

      {form.kind === 'resistance_bands' && (
        <>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-white">
              Bands (name and resistance)
            </legend>
            {form.bands.map((band, index) => (
              <div
                key={index}
                className="border-line grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2 border-b pb-2"
              >
                <input
                  aria-label="Band name"
                  placeholder="Name, e.g. Red"
                  className={`${inputClass} col-span-3`}
                  value={band.label}
                  maxLength={40}
                  onChange={(e) =>
                    update({
                      bands: replaceAt(form.bands, index, { label: e.target.value }),
                    })
                  }
                />
                <input
                  aria-label="Resistance"
                  placeholder="Resistance"
                  inputMode="decimal"
                  className={inputClass}
                  value={band.value}
                  onChange={(e) =>
                    update({
                      bands: replaceAt(form.bands, index, {
                        value: decimal(e.target.value),
                      }),
                    })
                  }
                />
                <UnitSelect
                  value={band.unit}
                  onChange={(unit) =>
                    update({ bands: replaceAt(form.bands, index, { unit }) })
                  }
                />
                <Button
                  variant="danger"
                  aria-label={`Remove band ${index + 1}`}
                  onClick={() =>
                    update({ bands: form.bands.filter((_, i) => i !== index) })
                  }
                >
                  ×
                </Button>
              </div>
            ))}
            <Button
              onClick={() =>
                update({
                  bands: [...form.bands, { label: '', value: '', unit: defaultUnit }],
                })
              }
            >
              Add band
            </Button>
          </fieldset>
          <Checkbox
            label="Has handles"
            checked={form.hasHandles}
            onChange={(hasHandles) => update({ hasHandles })}
          />
          <Checkbox
            label="Use a door anchor"
            checked={form.hasDoorAnchor}
            onChange={(hasDoorAnchor) => update({ hasDoorAnchor })}
          />
        </>
      )}

      {form.kind === 'bench' && (
        <MultiChips
          label="Backrest positions"
          options={benchPositionLabels}
          values={form.benchPositions}
          onChange={(benchPositions) => update({ benchPositions })}
        />
      )}

      {(form.kind === 'machine' || form.kind === 'other') && (
        <MultiChips
          label="What can you do with it?"
          options={capabilityLabels}
          values={form.capabilities}
          onChange={(capabilities) => update({ capabilities })}
        />
      )}

      <Field label="Product link (optional)">
        <input
          type="url"
          className={inputClass}
          value={form.url}
          onChange={(e) => update({ url: e.target.value })}
        />
      </Field>
      <Field label="Notes (optional)">
        <textarea
          className={`${inputClass} min-h-20 py-2`}
          maxLength={500}
          value={form.notes}
          onChange={(e) => update({ notes: e.target.value })}
        />
      </Field>
      {error && (
        <p role="alert" className="whitespace-pre-line text-red-400">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="primary">
          Save
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}
