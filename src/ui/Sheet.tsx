import { useEffect, useRef, type ReactNode } from 'react'

/** A panel that slides up from the bottom. Uses <dialog> for focus and Escape. */
export function Sheet({
  title,
  open,
  onClose,
  children,
}: {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      // Taps on the backdrop land on the dialog itself
      onClick={(event) => event.target === ref.current && onClose()}
      className="bg-surface border-line m-0 mx-auto mt-auto max-h-[85dvh] w-full max-w-2xl rounded-t-3xl border-t p-0 text-white backdrop:bg-black/70"
    >
      {open && (
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-3">
            <h2 className="text-xl font-bold">{title}</h2>
            <button
              type="button"
              className="text-accent min-h-11 min-w-11 font-semibold"
              onClick={onClose}
            >
              Close
            </button>
          </div>
          <div className="min-h-0 overflow-y-auto px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {children}
          </div>
        </div>
      )}
    </dialog>
  )
}
