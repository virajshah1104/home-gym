import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { AppRoutes } from './App.tsx'
import { AppDataProvider } from './features/app/AppDataProvider.tsx'
import { ErrorBoundary } from './features/recovery/ErrorBoundary.tsx'
import './index.css'
import { initTheme } from './ui/theme.ts'
import { ToastProvider } from './ui/ToastProvider.tsx'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

initTheme()
// iOS Safari only shows pressed (:active) styles when something listens for touches
document.addEventListener('touchstart', () => {}, { passive: true })

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <AppDataProvider>
        <HashRouter>
          <ToastProvider>
            <AppRoutes />
          </ToastProvider>
        </HashRouter>
      </AppDataProvider>
    </ErrorBoundary>
  </StrictMode>,
)
