import type { Macros } from '../../domain/schemas/nutrition.ts'

export const macroLine = ({ calories, protein, carbs, fat }: Macros) =>
  `${calories} kcal · P ${protein} g · C ${carbs} g · F ${fat} g`

const rows = [
  ['calories', 'Calories', 'kcal'],
  ['protein', 'Protein', 'g'],
  ['carbs', 'Carbs', 'g'],
  ['fat', 'Fat', 'g'],
] as const

/** Totals against the daily targets, with what has been eaten shaded in. */
export function MacroBars({
  planned,
  eaten,
  targets,
}: {
  planned: Macros
  eaten: Macros
  targets: Macros
}) {
  const share = (value: number, target: number) =>
    `${target > 0 ? Math.min(100, (value / target) * 100) : 0}%`

  return (
    <dl className="flex flex-col gap-2">
      {rows.map(([key, label, unit]) => (
        <div key={key}>
          <div className="flex justify-between gap-2 text-sm">
            <dt className="text-fg font-medium">{label}</dt>
            <dd className="tabular-nums">
              <span className="text-fg font-semibold">{planned[key]}</span> /{' '}
              {targets[key]} {unit}
              <span className="text-muted"> · eaten {eaten[key]}</span>
            </dd>
          </div>
          <div className="bg-line relative h-2 overflow-hidden rounded-full">
            <div
              className="bg-accent/40 absolute inset-y-0 left-0"
              style={{ width: share(planned[key], targets[key]) }}
            />
            <div
              className="bg-accent absolute inset-y-0 left-0"
              style={{ width: share(eaten[key], targets[key]) }}
            />
          </div>
        </div>
      ))}
    </dl>
  )
}
