export interface SWAClientPrincipal {
  identityProvider: string;
  userId: string;
  userDetails: string; // email
  userRoles: string[];
  claims: Array<{ typ: string; val: string }>;
}

export interface SWAAuthInfo {
  clientPrincipal: SWAClientPrincipal | null;
}

/**
 * Fetch the current user's identity from SWA's /.auth/me endpoint.
 * Returns null if not authenticated.
 */
export async function getSWAUser(): Promise<SWAClientPrincipal | null> {
  try {
    const response = await fetch('/.auth/me');
    if (!response.ok) return null;
    const data: SWAAuthInfo = await response.json();
    return data.clientPrincipal;
  } catch {
    return null;
  }
}

/**
 * Get a specific claim value from the client principal.
 */
export function getClaim(principal: SWAClientPrincipal, claimType: string): string | undefined {
  return principal.claims.find((c) => c.typ === claimType)?.val;
}

/**
 * Redirect to SWA login (Entra ID).
 */
export function loginRedirect(): void {
  window.location.href = '/.auth/login/aad';
}

/**
 * Redirect to SWA logout.
 */
export function logoutRedirect(): void {
  window.location.href = '/.auth/logout';
}
