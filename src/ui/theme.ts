import { useSyncExternalStore } from 'react'

/**
 * The theme is a setting of this device rather than of your data, so it lives in
 * localStorage, where `index.html` can read it before the first paint.
 */
export const themeLabels = { dark: 'Dark', light: 'Light', system: 'System' }
export type ThemeChoice = keyof typeof themeLabels

const KEY = 'home-gym-theme'
const BACKGROUNDS = { dark: '#0A0A0A', light: '#f4f4f2' }
const listeners = new Set<() => void>()
const prefersLight = () => matchMedia('(prefers-color-scheme: light)')

export function readTheme(): ThemeChoice {
  try {
    const stored = localStorage.getItem(KEY)
    return stored === 'light' || stored === 'system' ? stored : 'dark'
  } catch {
    return 'dark'
  }
}

export function resolveTheme(choice: ThemeChoice, systemPrefersLight: boolean) {
  if (choice !== 'system') return choice
  return systemPrefersLight ? 'light' : 'dark'
}

function apply(choice: ThemeChoice) {
  const theme = resolveTheme(choice, prefersLight().matches)
  document.documentElement.dataset.theme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', BACKGROUNDS[theme])
}

export function setTheme(choice: ThemeChoice) {
  try {
    localStorage.setItem(KEY, choice)
  } catch {
    // Still applies until the app is closed
  }
  apply(choice)
  listeners.forEach((listener) => listener())
}

/** Applies the saved theme and follows the device while set to System. */
export function initTheme() {
  apply(readTheme())
  prefersLight().addEventListener('change', () => apply(readTheme()))
}

export function useTheme(): ThemeChoice {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    readTheme,
    () => 'dark',
  )
}
