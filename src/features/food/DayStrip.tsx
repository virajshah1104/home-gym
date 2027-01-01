import { formatDate, parseDate } from '../../domain/dates.ts'
import { Icon } from '../../ui/Icon.tsx'
import { Ring } from '../../ui/Ring.tsx'

export interface DayProgress {
  date: string
  meals: number
  eaten: number
  plannedProtein: number
  eatenProtein: number
}

const share = (value: number, target: number) =>
  `${target > 0 ? Math.min(100, (value / target) * 100) : 0}%`

/** The week at a glance: a ring for meals eaten and a bar for protein. */
export function DayStrip({
  days,
  selected,
  today,
  proteinTarget,
  onSelect,
}: {
  days: DayProgress[]
  selected: string
  today: string
  proteinTarget: number
  onSelect: (date: string) => void
}) {
  return (
    <div>
      <div
        role="group"
        aria-label="Day"
        className="-mx-4 flex snap-x gap-1.5 overflow-x-auto px-4 py-0.5"
      >
        {days.map((day) => {
          const active = day.date === selected
          const done = day.meals > 0 && day.eaten >= day.meals
          return (
            <button
              key={day.date}
              type="button"
              aria-pressed={active}
              aria-label={`${formatDate(day.date, { weekday: 'long', day: 'numeric' })}: ${day.eaten} of ${day.meals} meals eaten, ${day.eatenProtein} of ${proteinTarget} g protein`}
              className={`flex min-w-11 flex-1 snap-center flex-col items-center gap-1 rounded-2xl border py-2 transition-[scale] duration-100 active:scale-95 motion-reduce:transition-none ${
                active ? 'border-accent bg-surface' : 'border-transparent'
              }`}
              onClick={() => onSelect(day.date)}
            >
              <span
                className={`text-[11px] font-semibold uppercase ${
                  day.date === today ? 'text-accent' : 'text-muted'
                }`}
              >
                {formatDate(day.date, { weekday: 'short' })}
              </span>
              <Ring fraction={day.meals ? day.eaten / day.meals : 0} className="size-9">
                {done ? (
                  <Icon name="check" className="text-accent size-4" />
                ) : (
                  <span className="text-sm font-bold">
                    {parseDate(day.date).getDate()}
                  </span>
                )}
              </Ring>
              <span className="bg-line relative h-1 w-7 overflow-hidden rounded-full">
                <span
                  className="bg-accent/35 absolute inset-y-0 left-0"
                  style={{ width: share(day.plannedProtein, proteinTarget) }}
                />
                <span
                  className="bg-accent absolute inset-y-0 left-0 transition-[width] duration-500"
                  style={{ width: share(day.eatenProtein, proteinTarget) }}
                />
              </span>
            </button>
          )
        })}
      </div>
      <p className="text-muted pt-1 text-center text-xs">
        Ring: meals eaten · Bar: protein
      </p>
    </div>
  )
}
