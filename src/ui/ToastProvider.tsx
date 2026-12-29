import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon.tsx'
import { ToastContext } from './toast.ts'

const VISIBLE_MS = 2000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string }>()
  const count = useRef(0)
  const show = useCallback((message: string) => {
    count.current += 1
    setToast({ id: count.current, message })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(undefined), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext value={show}>
      {children}
      {/* At the top and ignoring taps, so it never covers the workout controls */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.5rem)] z-50 flex justify-center px-4"
      >
        {toast && (
          <p
            key={toast.id}
            className="toast bg-fg text-bg flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold shadow-lg"
          >
            <Icon name="check" className="size-4" />
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext>
  )
}
