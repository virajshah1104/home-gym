import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { storePreset } from '../../data/storePresets.ts'
import { ANY_STORE } from '../../domain/grocery.ts'
import { newId, nowIso } from '../../domain/ids.ts'
import { keysOf } from '../../domain/schemas/keys.ts'
import { storeKindLabels, type Store } from '../../domain/schemas/profile.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Field } from '../../ui/Field.tsx'
import { Icon } from '../../ui/Icon.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { inputClass } from '../../ui/styles.ts'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'

const MAX_STORES = 8

export function StoresScreen() {
  const { store, data } = useAppData()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const profile = data.profile!
  const from = (location.state as { from?: string } | null)?.from ?? '/settings'
  const [area, setArea] = useState(profile.shopping?.area ?? '')
  const [stores, setStores] = useState<Store[]>(profile.shopping?.stores ?? [])
  const [error, setError] = useState<string>()

  const change = (id: string, changes: Partial<Store>) =>
    setStores((list) => list.map((s) => (s.id === id ? { ...s, ...changes } : s)))

  const usePreset = () => {
    if (!stores.length || window.confirm('Replace your list with the example stores?')) {
      setStores(storePreset)
      setError(undefined)
    }
  }

  const save = async () => {
    const named = stores.map((s) => ({ ...s, name: s.name.trim() }))
    if (named.some((s) => !s.name)) {
      return setError('Give every store a name, or remove it.')
    }
    const ids = new Set([...named.map((s) => s.id), ANY_STORE.id])
    const itemStores = Object.fromEntries(
      Object.entries(profile.shopping?.itemStores ?? {}).filter(([, id]) => ids.has(id)),
    )
    try {
      await store.profile.save({
        ...profile,
        shopping: {
          ...(area.trim() ? { area: area.trim() } : {}),
          stores: named,
          itemStores,
        },
        updatedAt: nowIso(),
      })
      toast('Stores saved')
      void navigate(from)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  return (
    <Screen
      title="Local stores"
      back={{ to: from, label: from === '/settings' ? 'Settings' : 'Groceries' }}
    >
      <p className="text-muted">
        Your grocery list is split by these stores. Rename them to the shops near you.
        Everything stays on this device.
      </p>
      <Button onClick={usePreset}>Use Indian Grocery, Trader Joe’s, Safeway</Button>
      <Field label="Your area (optional)">
        <input
          className={inputClass}
          placeholder="Town or neighborhood"
          value={area}
          maxLength={60}
          onChange={(e) => setArea(e.target.value)}
        />
      </Field>
      {stores.map((item, index) => (
        <Card key={item.id} title={`Store ${index + 1}`}>
          <div className="flex flex-col gap-3 pt-1">
            <Field label="Name">
              <input
                className={inputClass}
                value={item.name}
                maxLength={40}
                onChange={(e) => change(item.id, { name: e.target.value })}
              />
            </Field>
            <Field label="Best for">
              <select
                className={inputClass}
                value={item.kind}
                onChange={(e) =>
                  change(item.id, { kind: e.target.value as Store['kind'] })
                }
              >
                {keysOf(storeKindLabels).map((kind) => (
                  <option key={kind} value={kind}>
                    {storeKindLabels[kind]}
                  </option>
                ))}
              </select>
            </Field>
            <button
              type="button"
              className="text-danger min-h-11 self-start font-semibold"
              onClick={() => setStores(stores.filter((s) => s.id !== item.id))}
            >
              Remove {item.name || 'this store'}
            </button>
          </div>
        </Card>
      ))}
      {stores.length < MAX_STORES && (
        <Button
          onClick={() =>
            setStores([
              ...stores,
              { id: `store-${newId().slice(0, 8)}`, name: '', kind: 'other' },
            ])
          }
        >
          <Icon name="plus" />
          Add a store
        </Button>
      )}
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <Button variant="primary" className="min-h-14" onClick={() => void save()}>
        Save stores
      </Button>
    </Screen>
  )
}
