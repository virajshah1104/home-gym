import { useEffect } from 'react'
import { deviceSetting } from './deviceSetting.ts'

/** The rest and hold chime, off unless turned on. */
export const chimeSetting = deviceSetting('home-gym-chime')
export const useChimeOn = () => chimeSetting.useValue() === 'on'

let context: AudioContext | undefined

/** iOS only plays sound from audio that a tap has started. */
export function unlockAudio() {
  try {
    // Mix with music already playing instead of pausing it
    const session = (navigator as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'ambient'
    context ??= new AudioContext()
    if (context.state !== 'running') void context.resume()
  } catch {
    // No sound on this browser
  }
}

/** Two short rising notes. */
export function playChime() {
  if (!context) return
  const start = context.currentTime + 0.02
  for (const [offset, frequency] of [
    [0, 880],
    [0.18, 1318.5],
  ]) {
    const note = context.createOscillator()
    const volume = context.createGain()
    note.frequency.value = frequency
    volume.gain.setValueAtTime(0.0001, start + offset)
    volume.gain.exponentialRampToValueAtTime(0.25, start + offset + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.35)
    note.connect(volume).connect(context.destination)
    note.start(start + offset)
    note.stop(start + offset + 0.4)
  }
}

/** Chimes when a timer ends, if the app is open at that moment. */
export function useChimeAt(endsAt: string | undefined, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    document.addEventListener('pointerdown', unlockAudio)
    return () => document.removeEventListener('pointerdown', unlockAudio)
  }, [enabled])

  useEffect(() => {
    if (!enabled || !endsAt) return
    const end = Date.parse(endsAt)
    const wait = end - Date.now()
    if (wait <= 0) return
    const id = setTimeout(() => {
      // Skip it if the phone was locked and this fires late
      if (Date.now() - end < 2000) playChime()
    }, wait)
    return () => clearTimeout(id)
  }, [endsAt, enabled])
}
