import { useSyncExternalStore } from 'react'

/**
 * A setting of this device rather than of your data, kept in localStorage and left out
 * of backups.
 */
export function deviceSetting(key: string) {
  const listeners = new Set<() => void>()
  // Still works until the app is closed if storage is blocked
  let fallback = ''

  const read = (): string => {
    try {
      return localStorage.getItem(key) ?? fallback
    } catch {
      return fallback
    }
  }

  const write = (value: string) => {
    fallback = value
    try {
      localStorage.setItem(key, value)
    } catch {
      // Kept in memory only
    }
    listeners.forEach((listener) => listener())
  }

  const useValue = () =>
    useSyncExternalStore(
      (listener) => {
        listeners.add(listener)
        return () => listeners.delete(listener)
      },
      read,
      () => '',
    )

  return { read, write, useValue }
}
