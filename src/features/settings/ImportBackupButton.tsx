import { useRef, useState, type ChangeEvent } from 'react'
import { parseBackup } from '../../domain/backup.ts'
import { describeMerge } from '../../domain/merge.ts'
import type { Backup } from '../../domain/schemas/backup.ts'
import type { Store } from '../../storage/store.ts'
import { Button } from '../../ui/Button.tsx'
import { Sheet } from '../../ui/Sheet.tsx'
import { buttonClass } from '../../ui/styles.ts'
import { useToast } from '../../ui/toast.ts'
import { lastBackupSetting } from './backupSettings.ts'

const message = (reason: unknown) =>
  reason instanceof Error ? reason.message : String(reason)

function contents({ data }: Backup) {
  const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
  return [
    count(
      data.sessions.filter((s) => s.status === 'completed').length,
      'completed workout',
    ),
    count(data.bodyWeights.length, 'weigh-in'),
    count(data.mealPlans.length, 'meal plan'),
  ].join(', ')
}

/**
 * Imports a backup. With data already on the device, it asks whether to merge or
 * replace; on a fresh install it just restores.
 */
export function ImportBackupButton({
  store,
  label,
  hasData,
}: {
  store: Store
  label: string
  hasData: boolean
}) {
  const [status, setStatus] = useState<string>()
  const [chosen, setChosen] = useState<Backup>()
  const busy = useRef(false)
  const toast = useToast()

  const apply = async (backup: Backup, mode: 'merge' | 'replace') => {
    if (busy.current) return
    busy.current = true
    setChosen(undefined)
    try {
      if (mode === 'merge') {
        setStatus(describeMerge(await store.merge(backup.data)))
        toast('Backup merged')
      } else {
        await store.restore(backup.data)
        // The file just restored is a backup of what is now here
        lastBackupSetting.write(backup.exportedAt)
        toast('Backup restored')
      }
      // Ask the browser to keep the data, as setup does
      void navigator.storage?.persist?.()
    } catch (reason) {
      setStatus(message(reason))
    } finally {
      busy.current = false
    }
  }

  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    setStatus(undefined)
    try {
      if (file.size > 50_000_000) return setStatus('That file is too large.')
      const result = parseBackup(await file.text())
      if (!result.ok) return setStatus(result.error)
      if (hasData) return setChosen(result.backup)
      const date = new Date(result.backup.exportedAt).toLocaleString()
      if (
        window.confirm(
          `Restore the backup from ${date}? It has ${contents(result.backup)}.`,
        )
      ) {
        await apply(result.backup, 'replace')
      }
    } catch (reason) {
      setStatus(message(reason))
    }
  }

  const replace = (backup: Backup) => {
    if (
      window.confirm(
        'Replace everything on this device with the backup? Anything only on this device is lost.',
      )
    ) {
      void apply(backup, 'replace')
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label className={`${buttonClass.secondary} cursor-pointer`}>
        {label}
        <input
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={(event) => void read(event)}
        />
      </label>
      {status && (
        <p role="status" className="whitespace-pre-line">
          {status}
        </p>
      )}
      <Sheet
        title="Import backup"
        open={chosen !== undefined}
        onClose={() => setChosen(undefined)}
      >
        {chosen && (
          <div className="flex flex-col gap-3">
            <p className="text-muted">
              From {new Date(chosen.exportedAt).toLocaleString()}. It has{' '}
              {contents(chosen)}.
            </p>
            <Button
              variant="primary"
              className="min-h-14"
              onClick={() => void apply(chosen, 'merge')}
            >
              Merge (recommended)
            </Button>
            <p className="text-muted text-sm">
              Keeps what is on this device, adds what is new and takes the newer copy of
              anything edited. Deletions from the other device don’t carry over.
            </p>
            <Button variant="danger" onClick={() => replace(chosen)}>
              Replace everything
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  )
}
