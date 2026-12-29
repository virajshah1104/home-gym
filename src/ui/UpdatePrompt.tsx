import { useRegisterSW } from 'virtual:pwa-register/react'
import { buttonClass } from './styles.ts'

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh) return null

  return (
    <div
      role="status"
      className="bg-surface border-line flex shrink-0 items-center justify-between gap-3 border-t px-4 py-2"
    >
      <span>A new version is ready.</span>
      <button
        type="button"
        className={`${buttonClass.primary} font-bold`}
        onClick={() => void updateServiceWorker()}
      >
        Update
      </button>
    </div>
  )
}
