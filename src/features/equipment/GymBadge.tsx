import { useState } from 'react'
import { Icon } from '../../ui/Icon.tsx'
import { Sheet } from '../../ui/Sheet.tsx'
import { gymName, useGyms } from './useGyms.ts'

/** Shows the active gym. Tap it to switch. */
export function GymBadge() {
  const { profiles, active, select } = useGyms()
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        aria-label={`Training at ${gymName(active)}. Change gym`}
        className="border-accent text-accent active:bg-surface inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-bold transition-[scale] active:scale-95"
        onClick={() => setOpen(true)}
      >
        <Icon name="dumbbell" className="size-4" />
        {gymName(active)}
        <Icon name="down" className="size-4" />
      </button>
      <Sheet title="Where are you training?" open={open} onClose={() => setOpen(false)}>
        <div className="flex flex-col gap-2 py-2">
          {profiles.map((profile) => (
            <button
              key={profile.id}
              type="button"
              aria-pressed={profile.id === active.id}
              className={`active:bg-line flex min-h-14 items-center justify-between rounded-xl border px-4 font-semibold ${
                profile.id === active.id ? 'border-accent' : 'border-line'
              }`}
              onClick={() => {
                setOpen(false)
                void select(profile.id)
              }}
            >
              {gymName(profile)}
              {profile.id === active.id && <Icon name="check" className="text-accent" />}
            </button>
          ))}
        </div>
      </Sheet>
    </>
  )
}
