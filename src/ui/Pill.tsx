import type { ReactNode } from 'react'

export function Pill({
  children,
  tone = 'plain',
}: {
  children: ReactNode
  tone?: 'plain' | 'accent'
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${
        tone === 'accent' ? 'border-accent text-accent' : 'border-line bg-bg text-fg'
      }`}
    >
      {children}
    </span>
  )
}
