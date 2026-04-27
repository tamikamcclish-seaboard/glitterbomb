import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { getSwaUser } from './swaAuth'
import type { SwaUser } from './swaAuth'

interface UserContextValue {
  user: SwaUser | null
  isAdmin: boolean
  isLoading: boolean
}

const UserContext = createContext<UserContextValue>({ user: null, isAdmin: false, isLoading: true })

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SwaUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    getSwaUser().then(u => {
      setUser(u)
      setIsLoading(false)
    })
  }, [])

  const isAdmin = user?.userRoles?.includes('admin') ?? false
  return <UserContext.Provider value={{ user, isAdmin, isLoading }}>{children}</UserContext.Provider>
}

export function useCurrentUser() {
  return useContext(UserContext)
}
