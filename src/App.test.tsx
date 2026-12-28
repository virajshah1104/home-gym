import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import { AppRoutes } from './App.tsx'
import { AppDataContext } from './features/app/appData.ts'
import type { StoredData } from './domain/changes.ts'
import type { Store } from './storage/store.ts'
import { sampleData } from './testing/fixtures.ts'
import { navItems } from './ui/navItems.ts'

// Service workers don't exist under Node
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [false], updateServiceWorker: vi.fn() }),
}))

function render(path: string, data: StoredData) {
  // Rendering doesn't write, so no store is needed
  return renderToString(
    <AppDataContext value={{ store: {} as Store, data }}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AppDataContext>,
  )
}

it('renders a screen for every navigation item and settings page', () => {
  const data = { ...sampleData(), lastChange: null }
  const screens = [
    ...navItems.map(({ path, label }) => [path, label]),
    ['/settings/profile', 'Your profile'],
    ['/settings/equipment', 'Equipment'],
    ['/settings/assistant', 'AI assistant'],
  ]
  for (const [path, title] of screens) {
    expect(render(path, data)).toMatch(new RegExp(`<h1[^>]*>${title}</h1>`))
  }
})

it('starts onboarding when there is no profile', () => {
  const data = { ...sampleData(), profile: null, lastChange: null }
  expect(render('/settings', data)).toContain('Welcome')
})
