import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Icon } from '../../ui/Icon.tsx'

/** A titled card of rows, like the grouped lists in iOS Settings. */
export function SettingsGroup({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section>
      <h2 className="text-muted mb-1.5 px-4 text-xs font-bold tracking-wider uppercase">
        {title}
      </h2>
      <div className="bg-surface divide-line flex flex-col divide-y overflow-hidden rounded-2xl">
        {children}
      </div>
    </section>
  )
}

export function SettingsLink({
  to,
  label,
  detail,
}: {
  to: string
  label: string
  detail: string
}) {
  return (
    <Link to={to} className="active:bg-line flex min-h-16 items-center gap-3 px-4 py-2">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        <span className="text-muted block text-sm">{detail}</span>
      </span>
      <Icon name="chevron" className="text-muted size-4" />
    </Link>
  )
}
