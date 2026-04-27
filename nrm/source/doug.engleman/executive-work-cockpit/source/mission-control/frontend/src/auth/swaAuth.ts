/**
 * SWA Built-in Auth utilities.
 * Azure Static Web Apps injects user identity via /.auth/me.
 * No MSAL library is used — per PLATFORM.md binding constraint.
 */

export interface SwaUserClaim {
  typ: string;
  val: string;
}

export interface SwaClientPrincipal {
  identityProvider: string;
  userId: string;
  userDetails: string;
  userRoles: string[];
  claims?: SwaUserClaim[];
}

export interface SwaAuthResponse {
  clientPrincipal: SwaClientPrincipal | null;
}

export interface CurrentUser {
  userId: string;
  displayName: string;
  email: string;
  roles: string[];
  identityProvider: string;
  isAuthenticated: boolean;
}

/**
 * Fetches the current user from the SWA /.auth/me endpoint.
 * Returns null if the user is unauthenticated.
 */
export async function getSwaUser(): Promise<SwaClientPrincipal | null> {
  try {
    const response = await fetch('/.auth/me');
    if (!response.ok) return null;
    const payload: SwaAuthResponse = await response.json();
    return payload.clientPrincipal;
  } catch {
    return null;
  }
}

/**
 * Maps a SwaClientPrincipal to the app-level CurrentUser shape.
 */
export function toCurrentUser(principal: SwaClientPrincipal): CurrentUser {
  return {
    userId: principal.userId,
    displayName: principal.userDetails,
    email: principal.userDetails,
    roles: principal.userRoles,
    identityProvider: principal.identityProvider,
    isAuthenticated: true,
  };
}

/**
 * Redirects to the SWA logout endpoint, then returns to root.
 */
export function logout(): void {
  window.location.href = '/.auth/logout?post_logout_redirect_uri=/';
}

/**
 * Redirects to the Entra ID login page via SWA built-in auth.
 */
export function loginWithAad(returnUrl = '/'): void {
  const params = new URLSearchParams({ post_login_redirect_uri: returnUrl });
  window.location.href = `/.auth/login/aad?${params.toString()}`;
}
