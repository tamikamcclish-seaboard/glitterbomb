import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

export type ToastSeverity = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: string
  message: string
  severity: ToastSeverity
}

interface ToastContextValue {
  toasts: Toast[]
  showToast: (message: string, severity?: ToastSeverity) => void
  dismissToast: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    (message: string, severity: ToastSeverity = 'success') => {
      const id = crypto.randomUUID()
      setToasts((prev) => [...prev, { id, message, severity }])
      setTimeout(() => dismissToast(id), 3000)
    },
    [dismissToast]
  )

  return (
    <ToastContext.Provider value={{ toasts, showToast, dismissToast }}>
      {children}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}
