import { APP_NAME, CREATOR, VERSION, YEAR } from './brand.ts'

export function BrandFooter({ className = '' }: { className?: string }) {
  return (
    <footer className={`text-muted text-xs ${className}`}>
      <p className="font-semibold">
        {APP_NAME} v{VERSION}
      </p>
      <p>
        © {YEAR} · Built by {CREATOR}
      </p>
    </footer>
  )
}
