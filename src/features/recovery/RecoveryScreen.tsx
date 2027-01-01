import { useState } from 'react'
import { openStore } from '../../storage/store.ts'
import { Button } from '../../ui/Button.tsx'
import { UpdatePrompt } from '../../ui/UpdatePrompt.tsx'
import { exportToFile } from '../settings/exportToFile.ts'

/**
 * Shown when the app can't carry on. It opens storage itself, so data can still be
 * saved out, and offers any waiting update that may fix the problem.
 */
export function RecoveryScreen({ title, detail }: { title: string; detail: string }) {
  const [status, setStatus] = useState<string>()

  const exportData = async () => {
    setStatus(undefined)
    try {
      const store = await openStore()
      try {
        if (await exportToFile(store)) setStatus('Backup saved.')
      } finally {
        store.close()
      }
    } catch (reason) {
      setStatus(
        `Couldn’t export: ${reason instanceof Error ? reason.message : String(reason)}`,
      )
    }
  }

  return (
    <div className="fixed inset-0 flex flex-col overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div role="alert" className="mx-auto flex w-full max-w-md flex-col gap-3 p-6">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-muted">
          Your data is still on this device. Export a copy first, then reload.
        </p>
        <Button variant="primary" className="min-h-14" onClick={() => void exportData()}>
          Export my data
        </Button>
        <Button onClick={() => window.location.reload()}>Reload</Button>
        {status && <p role="status">{status}</p>}
        <p className="text-muted text-sm break-words">{detail}</p>
      </div>
      <UpdatePrompt />
    </div>
  )
}
