import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getSwaUser, toCurrentUser, type CurrentUser } from './swaAuth';

interface UserContextValue {
  user: CurrentUser | null;
  loading: boolean;
}

const UserContext = createContext<UserContextValue>({ user: null, loading: true });

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSwaUser().then(principal => {
      if (principal) {
        setUser(toCurrentUser(principal));
      }
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <UserContext.Provider value={{ user, loading }}>
      {children}
    </UserContext.Provider>
  );
}

export function useCurrentUser(): UserContextValue {
  return useContext(UserContext);
}
