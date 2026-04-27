import { SwaAuthResponse, CurrentUser } from '../types/reports'

export async function getSwaUser(): Promise<CurrentUser | null> {
  try {
    const res = await fetch('/.auth/me')
    if (!res.ok) return null
    const data: SwaAuthResponse = await res.json()
    if (!data.clientPrincipal) return null
    return toCurrentUser(data.clientPrincipal)
  } catch {
    return null
  }
}

export function toCurrentUser(principal: SwaAuthResponse['clientPrincipal']): CurrentUser | null {
  if (!principal) return null
  const email = principal.userDetails ?? ''
  const nameClaim = principal.claims?.find(c => c.typ === 'name')?.val ?? ''
  const displayName = nameClaim || email.split('@')[0]
  const parts = displayName.split(' ').filter(Boolean)
  const initials = parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : displayName.slice(0, 2).toUpperCase()
  return { userId: principal.userId, email, displayName, initials }
}

export function logout(): void {
  window.location.href = '/.auth/logout?post_logout_redirect_uri=/.auth/login/aad'
}
