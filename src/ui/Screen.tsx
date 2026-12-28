import type { ReactNode } from 'react'
import { Link } from 'react-router'

export function Screen({
  title,
  back,
  children,
}: {
  title: string
  back?: { to: string; label: string }
  children: ReactNode
}) {
  return (
    <>
      <header className="border-line shrink-0 border-b pt-[env(safe-area-inset-top)]">
        <div className="mx-auto w-full max-w-2xl px-4 py-3">
          {back && (
            <Link to={back.to} className="text-accent inline-flex min-h-11 items-center">
              ‹ {back.label}
            </Link>
          )}
          <h1 className="text-2xl font-bold">{title}</h1>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4">{children}</div>
      </div>
    </>
  )
}
