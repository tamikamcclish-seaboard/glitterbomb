export interface SwaUser {
  identityProvider: string;
  userId: string;
  userDetails: string;
  userRoles: string[];
  claims: Array<{ typ: string; val: string }>;
}

/** Cached raw SWA user for reuse in API headers. */
let cachedSwaUser: SwaUser | null = null;

/** Returns the cached SWA user (available after getSwaUser() resolves). */
export function getCachedSwaUser(): SwaUser | null {
  return cachedSwaUser;
}

export interface CurrentUser {
  displayName: string;
  email: string;
  initials: string;
}

export async function getSwaUser(): Promise<SwaUser | null> {
  // Local dev bypass — return a mock user when running on localhost
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return {
      identityProvider: 'aad',
      userId: 'dev-user',
      userDetails: 'stace.scoles@seaboardfoods.com',
      userRoles: ['authenticated', 'anonymous'],
      claims: [
        { typ: 'name', val: 'Stace Scoles' },
        { typ: 'preferred_username', val: 'stace.scoles@seaboardfoods.com' },
      ],
    };
  }

  try {
    const res = await fetch('/.auth/me');
    if (!res.ok) return null;
    const data = await res.json();
    const principal = data.clientPrincipal ?? null;
    cachedSwaUser = principal;
    return principal;
  } catch {
    return null;
  }
}

export function toCurrentUser(swaUser: SwaUser | null): CurrentUser | null {
  if (!swaUser) return null;

  const nameClaim = swaUser.claims?.find(
    c => c.typ === 'name' || c.typ === 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'
  );
  const emailClaim = swaUser.claims?.find(
    c =>
      c.typ === 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress' ||
      c.typ === 'preferred_username'
  );

  const displayName = nameClaim?.val ?? swaUser.userDetails ?? 'User';
  const email = emailClaim?.val ?? swaUser.userDetails ?? '';

  const parts = displayName.split(' ').filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : displayName.slice(0, 2).toUpperCase();

  return { displayName, email, initials };
}

export function logout(): void {
  window.location.href = '/.auth/logout';
}
