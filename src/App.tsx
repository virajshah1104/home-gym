import { Navigate, Route, Routes } from 'react-router'
import { useAppData } from './features/app/appData.ts'
import { AssistantScreen } from './features/assistant/AssistantScreen.tsx'
import { EquipmentScreen } from './features/equipment/EquipmentScreen.tsx'
import { FoodScreen } from './features/food/FoodScreen.tsx'
import { LibraryScreen } from './features/library/LibraryScreen.tsx'
import { MusicPlayer } from './features/music/MusicPlayer.tsx'
import { OnboardingScreen } from './features/onboarding/OnboardingScreen.tsx'
import { PlanScreen } from './features/plan/PlanScreen.tsx'
import { ProfileScreen } from './features/profile/ProfileScreen.tsx'
import { ProgressScreen } from './features/progress/ProgressScreen.tsx'
import { SettingsScreen } from './features/settings/SettingsScreen.tsx'
import { StoresScreen } from './features/settings/StoresScreen.tsx'
import { TodayScreen } from './features/today/TodayScreen.tsx'
import { WorkoutScreen } from './features/workout/WorkoutScreen.tsx'
import { AppShell } from './ui/AppShell.tsx'

export function AppRoutes() {
  const { data } = useAppData()
  if (!data.profile) return <OnboardingScreen />

  return (
    <>
      <Routes>
        {/* Full screen, without tabs, so nothing gets tapped by mistake */}
        <Route path="workout" element={<WorkoutScreen />} />
        <Route element={<AppShell />}>
          <Route index element={<TodayScreen />} />
          <Route path="plan" element={<PlanScreen />} />
          <Route path="food" element={<FoodScreen />} />
          <Route path="progress" element={<ProgressScreen />} />
          <Route path="library" element={<LibraryScreen />} />
          <Route path="settings" element={<SettingsScreen />} />
          <Route path="settings/profile" element={<ProfileScreen />} />
          <Route path="settings/equipment" element={<EquipmentScreen />} />
          <Route path="settings/stores" element={<StoresScreen />} />
          <Route path="settings/assistant" element={<AssistantScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      {/* Outside the routes, so music carries on between screens */}
      <MusicPlayer />
    </>
  )
}
