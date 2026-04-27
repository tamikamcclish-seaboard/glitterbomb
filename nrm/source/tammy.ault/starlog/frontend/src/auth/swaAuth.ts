export interface SwaUser {
  identityProvider: string;
  userId: string;
  userDetails: string;
  userRoles: string[];
  claims: Array<{ typ: string; val: string }>;
}

export interface StarLogUser {
  displayName: string;
  email: string;
  userId: string;
  role: string;
  initials: string;
}

export async function getSwaUser(): Promise<SwaUser | null> {
  const maxRetries = 2;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch('/.auth/me');
      if (!res.ok) {
        console.warn(`[StarLog Auth] /.auth/me returned ${res.status}`);
        return null;
      }
      const data = await res.json();
      const clientPrincipal = data.clientPrincipal;
      if (clientPrincipal) {
        return clientPrincipal;
      }
      // clientPrincipal is null — user not authenticated
      if (attempt < maxRetries) {
        // SWA CLI sometimes needs a moment after login
        await new Promise(r => setTimeout(r, 500));
        continue;
      }
      return null;
    } catch (err) {
      console.error('[StarLog Auth] Error fetching /.auth/me:', err);
      if (attempt < maxRetries) {
        await new Promise(r => setTimeout(r, 500));
        continue;
      }
      return null;
    }
  }
  return null;
}

export function toStarLogUser(swaUser: SwaUser | null): StarLogUser | null {
  if (!swaUser) return null;

  const nameClaim = swaUser.claims?.find(
    (c) =>
      c.typ === 'name' ||
      c.typ === 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name',
  );
  const emailClaim = swaUser.claims?.find(
    (c) =>
      c.typ ===
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress' ||
      c.typ === 'preferred_username',
  );
  const roleClaim = swaUser.claims?.find(
    (c) =>
      c.typ === 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role' ||
      c.typ === 'roles',
  );

  const displayName = nameClaim?.val ?? swaUser.userDetails ?? 'User';
  const email = emailClaim?.val ?? swaUser.userDetails ?? '';
  const role = roleClaim?.val ?? 'Resource';

  const parts = displayName.split(' ').filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase()
      : displayName.slice(0, 2).toUpperCase();

  return {
    displayName,
    email,
    userId: swaUser.userId,
    role,
    initials,
  };
}

export function login(): void {
  window.location.href = '/.auth/login/aad';
}

export function logout(): void {
  window.location.href = '/.auth/logout';
}
