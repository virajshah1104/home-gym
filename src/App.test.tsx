import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import { AppRoutes } from './App.tsx'
import { AppDataContext } from './features/app/appData.ts'
import type { StoredData } from './domain/changes.ts'
import { startSession } from './domain/workout.ts'
import type { Store } from './storage/store.ts'
import { NOW, sampleData } from './testing/fixtures.ts'
import { navItems } from './ui/navItems.ts'

// Service workers don't exist under Node
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [false], updateServiceWorker: vi.fn() }),
}))

type Logs = 'history' | 'bodyWeights' | 'mealPlans' | 'foodLogs' | 'nutrition'

function render(path: string, data: Omit<StoredData, Logs>) {
  const empty: Pick<StoredData, Logs> = {
    history: { sessions: [], sets: [] },
    bodyWeights: [],
    mealPlans: [],
    foodLogs: [],
    nutrition: null,
  }
  // Rendering doesn't write, so no store is needed
  return renderToString(
    <AppDataContext value={{ store: {} as Store, data: { ...empty, ...data } }}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AppDataContext>,
  )
}

it('renders a screen for every navigation item and settings page', () => {
  const data = { ...sampleData(), lastChange: null, workout: null }
  const screens = [
    ...navItems.map(({ path, label }) => [path, label]),
    ['/settings/profile', 'Your profile'],
    ['/settings/equipment', 'Equipment'],
    ['/settings/stores', 'Local stores'],
    ['/settings/assistant', 'AI assistant'],
  ]
  for (const [path, title] of screens) {
    expect(render(path, data)).toMatch(new RegExp(`<h1[^>]*>${title}</h1>`))
  }
})

it('starts onboarding when there is no profile', () => {
  const data = { ...sampleData(), profile: null, lastChange: null, workout: null }
  expect(render('/settings', data)).toContain('Welcome')
})

it('shows the workout in progress on Today and the workout screen', () => {
  const app = sampleData()
  const session = startSession({
    id: 's1',
    day: app.plans[0].days[0],
    equipmentProfileId: 'home',
    now: NOW,
  })
  const data = {
    ...app,
    lastChange: null,
    workout: { session, sets: [], previous: {} },
  }
  expect(render('/', data)).toContain('Resume workout')
  const screen = render('/workout', data)
  expect(screen).toContain('Dumbbell goblet squat')
  expect(screen).toContain('LOG SET')
  expect(screen).toContain('How to do Dumbbell goblet squat')
})

it('words extra sets sensibly', () => {
  const app = sampleData()
  const session = startSession({
    id: 's1',
    day: app.plans[0].days[0],
    equipmentProfileId: 'home',
    now: NOW,
  })
  const sets = [1, 2, 3, 4].map((setNumber) => ({
    id: `set-${setNumber}`,
    sessionId: 's1',
    slotId: 'a-squat',
    exerciseId: 'db-goblet-squat',
    setNumber,
    weight: 20,
    unit: 'lb' as const,
    reps: 10,
    durationSeconds: null,
    completedAt: NOW,
    createdAt: NOW,
    updatedAt: NOW,
  }))
  const workout = { session, sets, previous: {} }
  const screen = render('/workout', { ...app, lastChange: null, workout })
  expect(screen).toContain('4 sets done (target: 3)')
  expect(screen).not.toContain('4 of 3')
})

it('never shows a drawing for an unreviewed exercise', () => {
  const app = sampleData()
  const session = startSession({
    id: 's1',
    day: app.plans[0].days[0],
    equipmentProfileId: 'home',
    now: NOW,
  })
  const exercises = app.exercises.map((e) =>
    e.id === 'db-goblet-squat'
      ? { ...e, source: 'ai' as const, reviewed: false, demoId: 'db-goblet-squat' }
      : e,
  )
  const workout = { session, sets: [], previous: {} }
  const screen = render('/workout', { ...app, exercises, lastChange: null, workout })
  expect(screen).toContain('Unreviewed, so there is no drawing')
})
