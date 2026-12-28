import { useEffect, useState } from 'react'

export type OfflineStatus = 'preparing' | 'ready' | 'unsupported'

export function useOfflineStatus(): OfflineStatus {
  const [status, setStatus] = useState<OfflineStatus>(() =>
    'serviceWorker' in navigator ? 'preparing' : 'unsupported',
  )

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    // Resolves once a service worker is active, which is after precaching finishes
    void navigator.serviceWorker.ready.then(() => setStatus('ready'))
  }, [])

  return status
}
