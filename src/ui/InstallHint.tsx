import { deviceSetting } from './deviceSetting.ts'
import { inIosBrowserTab } from './environment.ts'

const dismissed = deviceSetting('home-gym-install-hint')

/**
 * Asks iPhone and iPad browser users to install the app. `setup` is shown before any
 * data exists, so it can't be dismissed.
 */
export function InstallHint({ setup = false }: { setup?: boolean }) {
  const hidden = dismissed.useValue() !== ''
  if (!inIosBrowserTab() || (!setup && hidden)) return null

  return (
    <aside
      aria-label="Add to Home Screen"
      className="border-warn bg-surface rounded-2xl border p-4"
    >
      <p className="text-warn font-bold">
        {setup ? 'Add to Home Screen first' : 'Keep your data safe'}
      </p>
      <p className="mt-1 text-sm">
        {setup
          ? 'Tap Share, then Add to Home Screen, and set up there. Data entered in this browser tab doesn’t carry over, and Safari may delete it after a week without a visit.'
          : 'Safari may delete data in a browser tab after a week without a visit. Export a backup, tap Share then Add to Home Screen, and import the backup there.'}
      </p>
      {!setup && (
        <button
          type="button"
          className="text-accent min-h-11 font-semibold"
          onClick={() => dismissed.write('yes')}
        >
          Got it
        </button>
      )}
    </aside>
  )
}
