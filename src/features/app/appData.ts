import { createContext, use } from 'react'
import type { StoredData } from '../../domain/changes.ts'
import type { Store } from '../../storage/store.ts'

export interface AppContextValue {
  store: Store
  data: StoredData
}

export const AppDataContext = createContext<AppContextValue | null>(null)

export function useAppData(): AppContextValue {
  const value = use(AppDataContext)
  if (!value) throw new Error('useAppData needs AppDataProvider')
  return value
}
