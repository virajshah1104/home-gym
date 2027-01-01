import { useState } from 'react'
import { embedUrl, parseYouTubeLink } from '../../domain/music.ts'
import { useMediaQuery, useOnline } from '../../ui/environment.ts'
import { Icon } from '../../ui/Icon.tsx'
import { buttonClass } from '../../ui/styles.ts'
import { musicSetting } from './musicSetting.ts'

/** Matches the `wide` layout in index.css. */
const WIDE_SCREEN = '(min-width: 48rem) and (min-height: 32rem)'

/**
 * A small YouTube player in the corner of large screens, online only. It stays mounted
 * between screens. Closing it stops the music: YouTube requires a visible player.
 */
export function MusicPlayer() {
  const link = parseYouTubeLink(musicSetting.useValue())
  const wide = useMediaQuery(WIDE_SCREEN)
  const online = useOnline()
  const [open, setOpen] = useState(false)

  if (!link || !wide || !online) return null

  return (
    <aside
      aria-label="Workout music"
      className="fixed right-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-30 flex flex-col items-end"
    >
      {open ? (
        <div className="bg-surface border-line w-80 overflow-hidden rounded-2xl border shadow-lg">
          <div className="flex items-center justify-between gap-2 px-3">
            <p className="text-sm font-semibold">Workout music</p>
            <button
              type="button"
              className="text-accent min-h-11 text-sm font-semibold"
              onClick={() => setOpen(false)}
            >
              Stop and close
            </button>
          </div>
          <iframe
            title="YouTube player"
            src={embedUrl(link)}
            className="block h-52 w-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      ) : (
        <button
          type="button"
          className={`${buttonClass.secondary} text-sm shadow-lg`}
          onClick={() => setOpen(true)}
        >
          <Icon name="music" className="size-4" />
          Music
        </button>
      )}
    </aside>
  )
}
