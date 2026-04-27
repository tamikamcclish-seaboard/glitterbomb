export interface ClientPrincipal {
  identityProvider: string;
  userId: string;
  userDetails: string;
  userRoles: string[];
  claims: { typ: string; val: string }[];
}

export interface CurrentUser {
  name: string;
  email: string;
  roles: string[];
}

export async function getSwaUser(): Promise<ClientPrincipal | null> {
  try {
    const response = await fetch('/.auth/me');
    const data = await response.json();
    return data.clientPrincipal ?? null;
  } catch {
    return null;
  }
}

export function toCurrentUser(principal: ClientPrincipal): CurrentUser {
  return {
    name: principal.userDetails,
    email: principal.claims?.find(c => c.typ === 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress')?.val ?? principal.userDetails,
    roles: principal.userRoles.filter(r => r !== 'anonymous' && r !== 'authenticated'),
  };
}

export function logout(): void {
  window.location.href = '/.auth/logout';
}
