import { useState, type ChangeEvent } from 'react'
import { parseBackup } from '../../domain/backup.ts'
import type { Store } from '../../storage/store.ts'
import { buttonClass } from '../../ui/styles.ts'
import { useToast } from '../../ui/toast.ts'

export function ImportBackupButton({ store, label }: { store: Store; label: string }) {
  const [status, setStatus] = useState<string>()
  const toast = useToast()

  const restore = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    setStatus(undefined)
    try {
      if (file.size > 50_000_000) return setStatus('That file is too large.')
      const result = parseBackup(await file.text())
      if (!result.ok) return setStatus(result.error)
      const date = new Date(result.backup.exportedAt).toLocaleString()
      const workouts = result.backup.data.sessions.filter(
        (s) => s.status === 'completed',
      ).length
      if (
        !window.confirm(
          `Replace everything on this device, including workout history, with the backup from ${date}? It has ${workouts} completed ${workouts === 1 ? 'workout' : 'workouts'}.`,
        )
      )
        return
      await store.restore(result.backup.data)
      toast('Backup restored')
    } catch (reason) {
      setStatus(reason instanceof Error ? reason.message : String(reason))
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
          onChange={(event) => void restore(event)}
        />
      </label>
      {status && (
        <p role="status" className="whitespace-pre-line">
          {status}
        </p>
      )}
    </div>
  )
}
