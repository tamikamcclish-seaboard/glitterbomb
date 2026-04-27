import { createContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { ClientPrincipal } from './swaAuth';
import { getSwaUser } from './swaAuth';

interface UserContextValue {
  user: ClientPrincipal | null;
  loading: boolean;
  isAuthenticated: boolean;
}

export const UserContext = createContext<UserContextValue>({
  user: null,
  loading: true,
  isAuthenticated: false,
});

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ClientPrincipal | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSwaUser()
      .then((principal) => {
        setUser(principal);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <UserContext.Provider value={{ user, loading, isAuthenticated: !!user }}>
      {children}
    </UserContext.Provider>
  );
}
