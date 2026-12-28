import type { ReactNode } from 'react'

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-surface rounded-2xl p-5">
      <h2 className="mb-1 text-lg font-semibold">{title}</h2>
      <div className="text-muted">{children}</div>
    </section>
  )
}
