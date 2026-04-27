import type { SwaUser, AuthUser } from './types';

const DEV_MOCK_USER: AuthUser = {
  upn: 'chris.massey@seaboardfoods.com',
  displayName: 'Chris Massey',
  userId: 'chris.massey',
};

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    const response = await fetch('/.auth/me');
    if (!response.ok) {
      if (import.meta.env.DEV) {
        return DEV_MOCK_USER;
      }
      return null;
    }

    const data: SwaUser = await response.json();

    if (!data.clientPrincipal) {
      if (import.meta.env.DEV) {
        return DEV_MOCK_USER;
      }
      return null;
    }

    const { userId, userDetails, claims } = data.clientPrincipal;
    const nameClaim = claims.find(
      (c) =>
        c.typ === 'name' ||
        c.typ === 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'
    );
    const displayName = nameClaim?.val ?? userDetails;

    return { upn: userDetails, displayName, userId };
  } catch {
    if (import.meta.env.DEV) {
      return DEV_MOCK_USER;
    }
    return null;
  }
}
