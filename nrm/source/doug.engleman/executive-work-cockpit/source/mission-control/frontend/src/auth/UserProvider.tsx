import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { getSwaUser, toCurrentUser, loginWithAad, type CurrentUser } from './swaAuth';

interface UserContextValue {
  user: CurrentUser | null;
  isLoading: boolean;
}

const UserContext = createContext<UserContextValue>({
  user: null,
  isLoading: true,
});

interface UserProviderProps {
  children: ReactNode;
}

/**
 * Loads the SWA user on mount. If unauthenticated, redirects to /.auth/login/aad.
 * Renders nothing (or a loading state) until auth is resolved.
 */
export function UserProvider({ children }: UserProviderProps) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getSwaUser().then((principal) => {
      if (!principal || !principal.userId) {
        // Unauthenticated — redirect to SWA login
        loginWithAad(window.location.pathname + window.location.search);
        return;
      }
      setUser(toCurrentUser(principal));
      setIsLoading(false);
    });
  }, []);

  if (isLoading) {
    // Return null while auth is resolving; redirect is in-flight
    return null;
  }

  return (
    <UserContext.Provider value={{ user, isLoading }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser(): UserContextValue {
  return useContext(UserContext);
}
