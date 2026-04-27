import { createContext, useState, useEffect, type ReactNode } from 'react';
import { getSwaUser, toStarLogUser, type StarLogUser } from './swaAuth';

export interface AuthContextValue {
  user: StarLogUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  isAuthenticated: false,
  isLoading: true,
});

const DEV_USER: StarLogUser = {
  displayName: 'Dev User',
  email: 'dev@localhost',
  userId: '00000000-0000-0000-0000-000000000001',
  role: 'Admin',
  initials: 'DU',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StarLogUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadUser() {
      // In local dev, /.auth/me isn't available — use DEV_USER immediately
      if (import.meta.env.DEV) {
        if (!cancelled) {
          setUser(DEV_USER);
          setIsLoading(false);
        }
        return;
      }

      try {
        const swaUser = await getSwaUser();
        if (cancelled) return;

        if (swaUser) {
          setUser(toStarLogUser(swaUser));
        } else {
          setUser(null);
        }
      } catch {
        if (cancelled) return;
        setUser(null);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadUser();
    return () => { cancelled = true; };
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}
