import { useEffect, useState, type ReactNode } from 'react'
import { openStore, type Store } from '../../storage/store.ts'
import { RecoveryScreen } from '../recovery/RecoveryScreen.tsx'
import { AppDataContext, type AppContextValue } from './appData.ts'

let opening: Promise<Store> | undefined

/** Opens local storage once and keeps every screen up to date with it. */
export function AppDataProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<AppContextValue>()
  const [error, setError] = useState<string>()

  useEffect(() => {
    let stop: (() => void) | undefined
    let cancelled = false
    const fail = (reason: unknown) => {
      console.error(reason)
      setError(reason instanceof Error ? reason.message : String(reason))
    }

    opening ??= openStore()
    opening.then((store) => {
      if (cancelled) return
      stop = store.watch((data) => setValue({ store, data }), fail)
    }, fail)

    return () => {
      cancelled = true
      stop?.()
    }
  }, [])

  if (error) {
    return (
      <RecoveryScreen
        title="Couldn’t open your data"
        detail={`Private browsing can block storage. Close other tabs of this app and reload. (${error})`}
      />
    )
  }
  if (!value) return <p className="text-muted p-6">Loading…</p>
  return <AppDataContext value={value}>{children}</AppDataContext>
}
