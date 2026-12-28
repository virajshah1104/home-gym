import { useEffect, useState } from 'react'

/**
 * The current time, refreshed often enough to redraw timers. Timers are worked out
 * from timestamps, so missed ticks while the phone is locked don't matter.
 */
export function useNow(intervalMs = 250): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const tick = () => setNow(Date.now())
    const id = setInterval(tick, intervalMs)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [intervalMs])

  return now
}
