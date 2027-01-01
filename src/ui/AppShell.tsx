import { NavLink, Outlet } from 'react-router'
import { BrandFooter } from './BrandFooter.tsx'
import { navItems } from './navItems.ts'
import { UpdatePrompt } from './UpdatePrompt.tsx'

export function AppShell() {
  return (
    <div className="wide:flex-row fixed top-0 right-(--music-right) bottom-(--music-bottom) left-0 flex flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Outlet />
        <UpdatePrompt />
      </main>

      <nav
        aria-label="Main"
        className="border-line wide:order-first wide:w-56 wide:flex-col wide:gap-1 wide:border-r wide:border-t-0 wide:p-3 flex shrink-0 border-t pb-[env(safe-area-inset-bottom)]"
      >
        <p className="wide:block hidden px-3 py-4 text-lg font-bold">Home Gym</p>
        {navItems.map(({ path, label, icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              `wide:flex-none wide:flex-row wide:justify-start wide:gap-3 wide:rounded-xl wide:px-3 wide:text-base active:bg-surface flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium ${
                isActive ? 'text-accent wide:bg-surface' : 'text-muted hover:text-fg'
              }`
            }
          >
            <svg
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={icon} />
            </svg>
            {label}
          </NavLink>
        ))}
        <BrandFooter className="wide:block mt-auto hidden px-3 py-2" />
      </nav>
    </div>
  )
}
