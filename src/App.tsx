import { Navigate, Route, Routes } from 'react-router'
import { LibraryScreen } from './features/library/LibraryScreen.tsx'
import { PlanScreen } from './features/plan/PlanScreen.tsx'
import { ProgressScreen } from './features/progress/ProgressScreen.tsx'
import { SettingsScreen } from './features/settings/SettingsScreen.tsx'
import { TodayScreen } from './features/today/TodayScreen.tsx'
import { AppShell } from './ui/AppShell.tsx'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<TodayScreen />} />
        <Route path="plan" element={<PlanScreen />} />
        <Route path="progress" element={<ProgressScreen />} />
        <Route path="library" element={<LibraryScreen />} />
        <Route path="settings" element={<SettingsScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
