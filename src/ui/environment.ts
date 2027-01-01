import { useSyncExternalStore } from 'react'

/**
 * True in a browser tab on iPhone or iPad, where Safari may delete unused data. Only
 * iOS defines `navigator.standalone`, which is true when opened from the Home Screen.
 */
export const inIosBrowserTab = () =>
  typeof navigator !== 'undefined' &&
  (navigator as { standalone?: boolean }).standalone === false

function currentHour() {
  const now = new Date()
  now.setMinutes(0, 0, 0)
  return now.getTime()
}

/**
 * Today's date, to the hour. It updates while the app stays open, including when a
 * phone resumes it the next day.
 */
export function useCurrentHour(): Date {
  const time = useSyncExternalStore(
    (listener) => {
      const id = setInterval(listener, 60_000)
      document.addEventListener('visibilitychange', listener)
      return () => {
        clearInterval(id)
        document.removeEventListener('visibilitychange', listener)
      }
    },
    currentHour,
    currentHour,
  )
  return new Date(time)
}

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (listener) => {
      const media = matchMedia(query)
      media.addEventListener('change', listener)
      return () => media.removeEventListener('change', listener)
    },
    () => matchMedia(query).matches,
    () => false,
  )
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    (listener) => {
      window.addEventListener('online', listener)
      window.addEventListener('offline', listener)
      return () => {
        window.removeEventListener('online', listener)
        window.removeEventListener('offline', listener)
      }
    },
    () => navigator.onLine,
    () => true,
  )
}
