export interface SwaUser {
  userId: string;
  userDetails: string;
  identityProvider: string;
  userRoles: string[];
  claims: { typ: string; val: string }[];
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

const DEV_USER: AppUser = {
  id: 'dev-user-001',
  name: 'Dev Admin',
  email: 'dev@seaboardfoods.com',
  roles: ['HRAdmin'],
};

export async function getSwaUser(): Promise<AppUser | null> {
  try {
    const res = await fetch('/.auth/me');
    if (!res.ok) return null;
    const data = await res.json();
    const principal: SwaUser | undefined = data?.clientPrincipal;
    if (!principal) return null;

    const email =
      principal.claims?.find(
        (c) => c.typ === 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'
      )?.val ?? principal.userDetails ?? '';

    return {
      id: principal.userId,
      name: principal.userDetails ?? principal.userId,
      email,
      roles: principal.userRoles?.filter(
        (r) => r !== 'anonymous' && r !== 'authenticated'
      ) ?? [],
    };
  } catch {
    return null;
  }
}

export function getDevUser(): AppUser {
  return DEV_USER;
}

export function hasRole(user: AppUser | null, ...roles: string[]): boolean {
  if (!user) return false;
  return roles.some((r) => user.roles.includes(r));
}
