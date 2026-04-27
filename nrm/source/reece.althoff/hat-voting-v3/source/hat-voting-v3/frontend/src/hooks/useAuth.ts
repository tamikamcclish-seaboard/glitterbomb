import { useEffect, useState } from 'react';
import type { ClientPrincipal } from '../types';

interface AuthMeResponse {
  clientPrincipal: ClientPrincipal | null;
}

const DEV_PRINCIPAL: ClientPrincipal = {
  userId: 'dev-user-1',
  userDetails: 'reece.althoff@seaboardfoods.com',
  identityProvider: 'aad',
};

export function useAuth(): ClientPrincipal | null | undefined {
  // undefined = loading, null = not authenticated, ClientPrincipal = authenticated
  const [principal, setPrincipal] = useState<ClientPrincipal | null | undefined>(undefined);

  useEffect(() => {
    // In local Vite dev, /.auth/me doesn't exist — skip the fetch and use dev identity immediately
    if (import.meta.env.DEV) {
      setPrincipal(DEV_PRINCIPAL);
      return;
    }

    fetch('/.auth/me')
      .then(r => r.json() as Promise<AuthMeResponse>)
      .then(data => setPrincipal(data.clientPrincipal ?? null))
      .catch(() => setPrincipal(null));
  }, []);

  return principal;
}
