import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { AppRoutes } from './App.tsx'
import { AppDataProvider } from './features/app/AppDataProvider.tsx'
import './index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <AppDataProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </AppDataProvider>
  </StrictMode>,
)
