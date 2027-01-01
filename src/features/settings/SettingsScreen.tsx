import { useState } from 'react'
import { daysAgo } from '../../domain/stats.ts'
import {
  experienceLabels,
  goalLabels,
  type UserProfile,
} from '../../domain/schemas/profile.ts'
import { BrandFooter } from '../../ui/BrandFooter.tsx'
import { Button } from '../../ui/Button.tsx'
import { Chips } from '../../ui/Chips.tsx'
import { useCurrentHour } from '../../ui/environment.ts'
import { Pill } from '../../ui/Pill.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { setTheme, themeLabels, useTheme, type ThemeChoice } from '../../ui/theme.ts'
import { useToast } from '../../ui/toast.ts'
import { useAppData } from '../app/appData.ts'
import { gymName } from '../equipment/useGyms.ts'
import { lastBackupSetting } from './backupSettings.ts'
import { exportToFile } from './exportToFile.ts'
import { ImportBackupButton } from './ImportBackupButton.tsx'
import { SettingsGroup, SettingsLink } from './SettingsGroup.tsx'
import { useOfflineStatus, type OfflineStatus } from './useOfflineStatus.ts'
import { WorkoutSettings } from './WorkoutSettings.tsx'

const offlineText: Record<OfflineStatus, string> = {
  preparing: 'Stay online for a moment.',
  ready: 'The app opens without a connection.',
  unsupported: 'Offline use needs HTTPS or localhost.',
}

const offlineBadge: Record<OfflineStatus, string> = {
  preparing: 'Getting ready',
  ready: 'Offline ready',
  unsupported: 'Online only',
}

const themeMessages: Record<ThemeChoice, string> = {
  dark: 'Dark theme',
  light: 'Light theme',
  system: 'Following your device',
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
  const theme = useTheme()
  const toast = useToast()
  const [exportError, setExportError] = useState<string>()
  const lastBackup = lastBackupSetting.useValue()
  const now = useCurrentHour()
  const equipmentProfile = data.equipmentProfiles.find(
    (p) => p.id === data.settings.activeEquipmentProfileId,
  )!

  const exportData = async () => {
    try {
      if (await exportToFile(store)) toast('Backup exported')
      setExportError(undefined)
    } catch (reason) {
      setExportError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  return (
    <Screen title="Settings">
      <SettingsGroup title="Training">
        <SettingsLink
          to="/settings/profile"
          label="Profile"
          detail={data.profile ? profileSummary(data.profile) : ''}
        />
        <SettingsLink
          to="/settings/equipment"
          label="Equipment"
          detail={`Active: ${gymName(equipmentProfile)}`}
        />
        <SettingsLink
          to="/settings/assistant"
          label="AI assistant"
          detail="Review suggestions before anything changes"
        />
      </SettingsGroup>

      <SettingsGroup title="Food">
        <SettingsLink
          to="/settings/stores"
          label="Local stores"
          detail={
            data.profile?.shopping?.stores.map((s) => s.name).join(', ') ||
            'Sort your grocery list by shop'
          }
        />
      </SettingsGroup>

      <WorkoutSettings />

      <SettingsGroup title="Appearance">
        <div className="px-4 py-3">
          <Chips
            label="Theme"
            options={(Object.keys(themeLabels) as ThemeChoice[]).map((value) => ({
              value,
              label: themeLabels[value],
            }))}
            value={theme}
            onChange={(choice) => {
              setTheme(choice)
              toast(themeMessages[choice])
            }}
          />
        </div>
      </SettingsGroup>

      <SettingsGroup title="Data">
        <div className="flex flex-col gap-3 px-4 py-3">
          <p className="text-muted text-sm">
            Data, including workouts, weigh-ins and meals, stays on this device. Export it
            to keep a copy or move to another device.
          </p>
          <div className="flex flex-wrap items-start gap-2">
            <Button onClick={() => void exportData()}>Export backup</Button>
            <ImportBackupButton store={store} label="Import backup" hasData />
          </div>
          <p className="text-muted text-sm">
            {lastBackup
              ? `Last backup from this device: ${daysAgo(lastBackup, now).toLowerCase()}.`
              : 'No backup from this device yet.'}
          </p>
          {exportError && (
            <p role="alert" className="text-danger">
              Couldn’t export: {exportError}
            </p>
          )}
        </div>
      </SettingsGroup>

      <SettingsGroup title="About">
        <div className="flex min-h-16 items-center justify-between gap-3 px-4 py-2">
          <span className="min-w-0">
            <span className="block font-semibold">Offline use</span>
            <span role="status" className="text-muted block text-sm">
              {offlineText[offlineStatus]}
            </span>
          </span>
          <Pill tone={offlineStatus === 'ready' ? 'accent' : 'plain'}>
            {offlineBadge[offlineStatus]}
          </Pill>
        </div>
      </SettingsGroup>

      <BrandFooter className="pb-2 text-center" />
    </Screen>
  )
}
