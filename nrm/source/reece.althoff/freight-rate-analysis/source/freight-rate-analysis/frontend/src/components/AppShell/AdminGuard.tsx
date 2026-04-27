import { Navigate } from 'react-router-dom'
import { useCurrentUser } from '../../auth/UserProvider'

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { isAdmin, isLoading } = useCurrentUser()
  if (isLoading) return null
  if (!isAdmin) return <Navigate to="/" replace />
  return <>{children}</>
}
