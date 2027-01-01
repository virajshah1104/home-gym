import { useState } from 'react'
import { workoutsToBackUp } from '../../domain/backupReminder.ts'
import { nowIso } from '../../domain/ids.ts'
import { Button } from '../../ui/Button.tsx'
import { Card } from '../../ui/Card.tsx'
import { useCurrentHour } from '../../ui/environment.ts'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'
import { backupSnoozeSetting, lastBackupSetting } from '../settings/backupSettings.ts'
import { exportToFile } from '../settings/exportToFile.ts'

export function BackupReminder() {
  const { store, data } = useAppData()
  const toast = useToast()
  const [error, setError] = useState<string>()
  const lastBackup = lastBackupSetting.useValue()
  const waiting = workoutsToBackUp(
    data.history.sessions,
    lastBackup,
    backupSnoozeSetting.useValue(),
    useCurrentHour(),
  )
  if (!waiting) return null

  const exportData = async () => {
    try {
      if (await exportToFile(store)) toast('Backup exported')
      setError(undefined)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  return (
    <Card title="Back up your workouts">
      <p className="mb-3">
        {lastBackup
          ? `${waiting} ${waiting === 1 ? 'workout' : 'workouts'} since your last backup.`
          : `${waiting} workouts and no backup yet.`}{' '}
        Save the file somewhere safe, such as iCloud Drive.
      </p>
      <div className="flex gap-2">
        <Button variant="primary" onClick={() => void exportData()}>
          Export backup
        </Button>
        <Button onClick={() => backupSnoozeSetting.write(nowIso())}>Later</Button>
      </div>
      {error && (
        <p role="alert" className="text-danger pt-2">
          {error}
        </p>
      )}
    </Card>
  )
}
