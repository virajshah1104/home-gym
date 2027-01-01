const chip = (selected: boolean) =>
  `min-h-11 rounded-full border text-sm font-medium transition-[scale] duration-100 active:scale-95 motion-reduce:transition-none ${
    selected ? 'border-accent bg-accent text-on-accent' : 'border-line bg-bg text-fg'
  }`

export function Chips<T extends string | number>({
  label,
  options,
  value,
  onChange,
  hideLabel = false,
  segmented = false,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T | undefined
  onChange: (value: T) => void
  hideLabel?: boolean
  /** One row of equal widths, for tabs and days, which mustn't wrap. */
  segmented?: boolean
}) {
  return (
    <fieldset>
      <legend className={hideLabel ? 'sr-only' : 'mb-1 text-sm font-medium text-fg'}>
        {label}
      </legend>
      <div
        className={
          segmented ? 'grid auto-cols-fr grid-flow-col gap-1.5' : 'flex flex-wrap gap-2'
        }
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            className={`${chip(option.value === value)} ${segmented ? 'px-1 leading-tight whitespace-pre-line' : 'px-4'}`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function MultiChips<T extends string>({
  label,
  options,
  values,
  onChange,
}: {
  label: string
  options: Record<T, string>
  values: T[]
  onChange: (values: T[]) => void
}) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-fg">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(options) as T[]).map((key) => {
          const selected = values.includes(key)
          return (
            <button
              key={key}
              type="button"
              aria-pressed={selected}
              className={`${chip(selected)} px-4`}
              onClick={() =>
                onChange(selected ? values.filter((v) => v !== key) : [...values, key])
              }
            >
              {options[key]}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
