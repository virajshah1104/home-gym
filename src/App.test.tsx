import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import { AppRoutes } from './App.tsx'
import { navItems } from './ui/navItems.ts'

// Service workers don't exist under Node
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [false], updateServiceWorker: vi.fn() }),
}))

it('renders a screen for every navigation item', () => {
  for (const { path, label } of navItems) {
    const html = renderToString(
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>,
    )
    expect(html).toMatch(new RegExp(`<h1[^>]*>${label}</h1>`))
  }
})
