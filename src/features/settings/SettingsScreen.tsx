import { Link } from 'react-router'
import { nowIso } from '../../domain/ids.ts'
import {
  experienceLabels,
  goalLabels,
  type UserProfile,
} from '../../domain/schemas/profile.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { buttonClass } from '../../ui/styles.ts'
import { useAppData } from '../app/appData.ts'
import { ImportBackupButton } from './ImportBackupButton.tsx'
import { saveFile } from './saveFile.ts'
import { useOfflineStatus, type OfflineStatus } from './useOfflineStatus.ts'

const offlineText: Record<OfflineStatus, string> = {
  preparing: 'Not ready yet. Stay online for a moment.',
  ready: 'Ready. The app opens without a connection.',
  unsupported: 'Unavailable here. Offline use needs HTTPS or localhost.',
}

function profileSummary(profile: UserProfile) {
  return [
    goalLabels[profile.goal],
    experienceLabels[profile.experience],
    `${profile.schedule.daysPerWeek} days a week`,
  ].join(' · ')
}

export function SettingsScreen() {
  const { store, data } = useAppData()
  const offlineStatus = useOfflineStatus()
  const equipmentProfile = data.equipmentProfiles.find(
    (p) => p.id === data.settings.activeEquipmentProfileId,
  )

  const exportData = async () => {
    const now = nowIso()
    const backup = await store.exportBackup(now)
    await saveFile(
      `home-gym-backup-${now.slice(0, 10)}.json`,
      JSON.stringify(backup, null, 2),
    )
  }

  return (
    <Screen title="Settings">
      <Card title="Profile">
        <p className="mb-3">{data.profile && profileSummary(data.profile)}</p>
        <Link to="/settings/profile" className={buttonClass.secondary}>
          Edit profile
        </Link>
      </Card>
      <Card title="Equipment">
        <p className="mb-3">Active: {equipmentProfile?.name}</p>
        <Link to="/settings/equipment" className={buttonClass.secondary}>
          Manage equipment
        </Link>
      </Card>
      <Card title="AI assistant">
        <p className="mb-3">
          Copy a prompt into any assistant, then review its suggestions before anything
          changes.
        </p>
        <Link to="/settings/assistant" className={buttonClass.secondary}>
          Open assistant
        </Link>
      </Card>
      <Card title="Backup">
        <p className="mb-3">
          Data, including workout history, stays on this device. Export it to keep a copy
          or move to another device.
        </p>
        <div className="flex flex-col items-start gap-2">
          <Button onClick={() => void exportData()}>Export backup</Button>
          <ImportBackupButton store={store} label="Import backup" />
        </div>
      </Card>
      <Card title="Offline">
        <p role="status">{offlineText[offlineStatus]}</p>
      </Card>
    </Screen>
  )
}
