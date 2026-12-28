import { useEffect, useState } from 'react'

/**
 * Keeps the screen on while mounted. The browser releases the lock when the app is
 * hidden, so it is requested again on return (and on the next tap, if that fails).
 * Returns whether the lock is held.
 */
export function useWakeLock(): boolean {
  const [held, setHeld] = useState(false)

  useEffect(() => {
    if (!('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let requesting = false
    let stopped = false

    const acquire = async () => {
      if (stopped || requesting || lock || document.visibilityState !== 'visible') return
      requesting = true
      try {
        const sentinel = await navigator.wakeLock.request('screen')
        if (stopped) return void sentinel.release()
        lock = sentinel
        setHeld(true)
        sentinel.addEventListener('release', () => {
          lock = null
          setHeld(false)
        })
      } catch {
        // Refused, for example in Low Power Mode. The workout carries on without it.
        setHeld(false)
      } finally {
        requesting = false
      }
    }
    const retry = () => void acquire()

    retry()
    document.addEventListener('visibilitychange', retry)
    document.addEventListener('pointerdown', retry)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', retry)
      document.removeEventListener('pointerdown', retry)
      void lock?.release()
    }
  }, [])

  return held
}
