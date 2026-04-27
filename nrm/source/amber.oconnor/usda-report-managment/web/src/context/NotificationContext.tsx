import React, { createContext, useContext, useState, useCallback } from 'react'

export type NotificationSeverity = 'success' | 'error' | 'info' | 'warning'

interface Notification {
  id: number
  severity: NotificationSeverity
  title: string
  message?: string
}

interface NotificationContextValue {
  notifications: Notification[]
  showNotification: (severity: NotificationSeverity, title: string, message?: string) => void
  dismissNotification: (id: number) => void
}

const NotificationContext = createContext<NotificationContextValue>({
  notifications: [],
  showNotification: () => {},
  dismissNotification: () => {}
})

let nextId = 1

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([])

  const showNotification = useCallback((severity: NotificationSeverity, title: string, message?: string) => {
    const id = nextId++
    setNotifications(prev => [...prev, { id, severity, title, message }])
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 5000)
  }, [])

  const dismissNotification = useCallback((id: number) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }, [])

  return (
    <NotificationContext.Provider value={{ notifications, showNotification, dismissNotification }}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotification() {
  return useContext(NotificationContext)
}
