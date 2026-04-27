// Phase 2: replace with real /.auth/me call
export interface SwaUser {
  userId: string
  userDetails: string // UPN
  userRoles: string[]
  identityProvider: string
}

export async function getSwaUser(): Promise<SwaUser | null> {
  // In dev with VITE_USE_MOCK_SERVICES=true, return a mock user
  if (import.meta.env.VITE_USE_MOCK_SERVICES === 'true') {
    return {
      userId: 'mock-user-id',
      userDetails: 'reece.althoff@seaboardfoods.com',
      userRoles: ['authenticated', 'admin'],
      identityProvider: 'aad',
    }
  }
  try {
    const resp = await fetch('/.auth/me')
    if (!resp.ok) return null
    const data = await resp.json()
    return data.clientPrincipal ?? null
  } catch {
    return null
  }
}

export function logout(): void {
  window.location.href = '/.auth/logout'
}
