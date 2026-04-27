export interface ClientPrincipal {
  identityProvider: string;
  userId: string;
  userDetails: string;
  userRoles: string[];
}

export interface AuthResponse {
  clientPrincipal: ClientPrincipal | null;
}

export async function getSwaUser(): Promise<ClientPrincipal | null> {
  // Local dev: return mock user (no SWA auth available)
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return {
      identityProvider: 'aad',
      userId: 'mock-alice-id',
      userDetails: 'Alice Johnson',
      userRoles: ['authenticated', 'anonymous'],
    };
  }

  try {
    const response = await fetch('/.auth/me');
    if (!response.ok) return null;
    const data: AuthResponse = await response.json();
    return data.clientPrincipal;
  } catch {
    return null;
  }
}

export function getLoginUrl(): string {
  return '/.auth/login/aad';
}

export function getLogoutUrl(): string {
  return '/.auth/logout';
}
