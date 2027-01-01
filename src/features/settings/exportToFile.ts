import { nowIso } from '../../domain/ids.ts'
import type { Store } from '../../storage/store.ts'
import { lastBackupSetting } from './backupSettings.ts'
import { saveFile } from './saveFile.ts'

/** Saves a backup file. Returns false if the user cancelled. */
export async function exportToFile(store: Store): Promise<boolean> {
  const now = nowIso()
  const backup = await store.exportBackup(now)
  const saved = await saveFile(
    `home-gym-backup-${now.slice(0, 10)}.json`,
    JSON.stringify(backup, null, 2),
  )
  if (saved) lastBackupSetting.write(now)
  return saved
}
