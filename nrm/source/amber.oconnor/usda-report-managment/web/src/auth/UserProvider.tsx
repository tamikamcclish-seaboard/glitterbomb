import React, { createContext, useContext, useEffect, useState } from 'react'
import { CurrentUser } from '../types/reports'
import { getSwaUser } from './swaAuth'

interface UserContextValue {
  user: CurrentUser | null
  loading: boolean
}

const UserContext = createContext<UserContextValue>({ user: null, loading: true })

// Mock user for local development (no SWA)
const DEV_USER: CurrentUser = {
  userId: 'dev-user-001',
  email: 'dev@localhost',
  displayName: 'Dev User',
  initials: 'DU',
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // In local dev (Vite), use mock user since SWA auth isn't available
    if (import.meta.env.DEV) {
      setUser(DEV_USER)
      setLoading(false)
      return
    }

    getSwaUser().then(u => {
      if (!u) {
        window.location.href = '/.auth/login/aad'
        return
      }
      setUser(u)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return null // or a spinner
  }

  return <UserContext.Provider value={{ user, loading }}>{children}</UserContext.Provider>
}

export function useCurrentUser(): CurrentUser {
  const { user } = useContext(UserContext)
  if (!user) throw new Error('useCurrentUser called outside authenticated context')
  return user
}
