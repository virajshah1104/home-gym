import { useState, type FormEvent } from 'react'
import { parseYouTubeLink } from '../../domain/music.ts'
import { Button } from '../../ui/Button.tsx'
import { chimeSetting, playChime, unlockAudio, useChimeOn } from '../../ui/chime.ts'
import { Checkbox, Field } from '../../ui/Field.tsx'
import { inputClass } from '../../ui/styles.ts'
import { useToast } from '../../ui/toast.ts'
import { musicSetting } from '../music/musicSetting.ts'
import { SettingsGroup } from './SettingsGroup.tsx'

/** Sound and music, both kept on this device. */
export function WorkoutSettings() {
  const toast = useToast()
  const chime = useChimeOn()
  const saved = musicSetting.useValue()
  const [link, setLink] = useState(saved)
  const [error, setError] = useState<string>()

  const saveLink = (event: FormEvent) => {
    event.preventDefault()
    const text = link.trim()
    if (text && !parseYouTubeLink(text)) {
      return setError('Paste a YouTube or YouTube Music playlist or video link.')
    }
    setError(undefined)
    musicSetting.write(text)
    toast(text ? 'Music link saved' : 'Music turned off')
  }

  return (
    <SettingsGroup title="Workout">
      <div className="px-4 py-3">
        <Checkbox
          label="Chime when a rest or hold ends"
          checked={chime}
          onChange={(on) => {
            chimeSetting.write(on ? 'on' : 'off')
            if (on) unlockAudio()
          }}
        />
        <p className="text-muted mb-2 text-sm">
          iPhone’s silent switch mutes it, and it can’t play while the screen is locked.
        </p>
        <Button
          onClick={() => {
            unlockAudio()
            playChime()
          }}
        >
          Test sound
        </Button>
      </div>
      <form className="flex flex-col gap-2 px-4 py-3" onSubmit={saveLink}>
        <Field
          label="Music playlist (YouTube or YouTube Music)"
          hint="Adds a Music button on large screens, such as your computer, while online. Closing the player stops the music."
        >
          <input
            type="url"
            className={inputClass}
            placeholder="https://music.youtube.com/playlist?list=…"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
        </Field>
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        <Button type="submit" className="self-start">
          Save link
        </Button>
      </form>
    </SettingsGroup>
  )
}
