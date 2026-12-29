import { createContext, use } from 'react'

export const ToastContext = createContext<(message: string) => void>(() => {})

/** Shows a short confirmation that goes away on its own. */
export const useToast = () => use(ToastContext)
