import type { ReactNode } from 'react'

export function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <header className="border-line shrink-0 border-b pt-[env(safe-area-inset-top)]">
        <h1 className="mx-auto w-full max-w-2xl px-4 py-3 text-2xl font-bold">{title}</h1>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4">{children}</div>
      </div>
    </>
  )
}
