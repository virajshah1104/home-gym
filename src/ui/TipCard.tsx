import { deviceSetting } from './deviceSetting.ts'
import { Icon } from './Icon.tsx'

const tips = {
  food: {
    seen: deviceSetting('home-gym-tip-food'),
    title: 'How food fits your training',
    lines: [
      'Protein helps rebuild what your workouts use. Your daily target comes from your weight and goal.',
      'Plan a week under Meals, then shop from Groceries, sorted by your stores.',
      'Tap Log eaten as you go. No need to be perfect.',
    ],
  },
  progress: {
    seen: deviceSetting('home-gym-tip-progress'),
    title: 'Small steps add up',
    lines: [
      'Finish workouts to see volume, trends and records here.',
      'Log your weight weekly. It also keeps your food targets current.',
      'Train, hit your protein and sleep well. Strength follows.',
    ],
  },
}

/** A short welcome shown until dismissed on this device. */
export function TipCard({ id }: { id: keyof typeof tips }) {
  const { seen, title, lines } = tips[id]
  if (seen.useValue()) return null

  return (
    <aside
      aria-label="Quick-start tip"
      className="border-accent/50 bg-surface rounded-2xl border p-4"
    >
      <p className="text-accent flex items-center gap-2 font-bold">
        <Icon name="bulb" />
        {title}
      </p>
      <ul className="text-muted mt-2 list-disc space-y-1 pl-5 text-sm">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <button
        type="button"
        className="text-accent mt-1 min-h-11 font-semibold"
        onClick={() => seen.write('seen')}
      >
        Got it
      </button>
    </aside>
  )
}
