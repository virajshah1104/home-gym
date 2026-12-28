import { Card } from '../../ui/Card.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { useOfflineStatus, type OfflineStatus } from './useOfflineStatus.ts'

const offlineText: Record<OfflineStatus, string> = {
  preparing: 'Not ready yet. Stay online for a moment.',
  ready: 'Ready. The app opens without a connection.',
  unsupported: 'Unavailable here. Offline use needs HTTPS or localhost.',
}

export function SettingsScreen() {
  const offlineStatus = useOfflineStatus()

  return (
    <Screen title="Settings">
      <Card title="Offline">
        <p role="status">{offlineText[offlineStatus]}</p>
      </Card>
      <Card title="Profile and equipment">
        Body details, goals, schedule, diet and equipment profiles. Coming in Phase 1.
      </Card>
      <Card title="Backup">JSON export and import. Coming in Phase 2.</Card>
    </Screen>
  )
}
