export interface SwaUser {
  identityProvider: string;
  userId: string;
  userDetails: string;
  userRoles: string[];
  claims: Array<{ typ: string; val: string }>;
}

export interface CurrentUser {
  displayName: string;
  email: string;
  initials: string;
  isAdmin: boolean;
}

export async function getSwaUser(): Promise<SwaUser | null> {
  try {
    const res = await fetch('/.auth/me');
    if (!res.ok) return null;
    const data = await res.json();
    return data.clientPrincipal ?? null;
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

  return { displayName, email, initials, isAdmin: false };
}

export function logout(): void {
  window.location.href = '/.auth/logout';
}
