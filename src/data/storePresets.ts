import type { Store } from '../domain/schemas/profile.ts'

/**
 * An example set of stores, applied only if the user chooses it. Names are editable; the
 * `kind` is what decides which ingredients go where.
 */
export const storePreset: Store[] = [
  { id: 'indian', name: 'Indian Grocery', kind: 'indian' },
  { id: 'specialty', name: 'Trader Joe’s', kind: 'specialty' },
  { id: 'supermarket', name: 'Safeway', kind: 'supermarket' },
  { id: 'other', name: 'Other / any store', kind: 'other' },
]
