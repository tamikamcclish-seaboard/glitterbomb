import { useMsal } from '@azure/msal-react';
import { loginRequest, API_BASE_URL } from '../auth/msalConfig';

/**
 * Returns a fetch wrapper that automatically attaches a Bearer token
 * acquired from MSAL for the current signed-in user.
 */
export function useAuthenticatedFetch() {
  const { instance, accounts } = useMsal();

  async function authFetch(path: string, init?: RequestInit): Promise<Response> {
    const account = accounts[0];
    if (!account) throw new Error('No signed-in account');

    const tokenResponse = await instance.acquireTokenSilent({
      ...loginRequest,
      account,
    });

    const headers = new Headers(init?.headers);
    headers.set('Authorization', `Bearer ${tokenResponse.accessToken}`);
    headers.set('Content-Type', 'application/json');

    return fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  }

  return authFetch;
}
