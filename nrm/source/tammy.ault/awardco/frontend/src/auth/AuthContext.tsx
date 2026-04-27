import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AppUser, getSwaUser, getDevUser } from './swaAuth';

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  error: string | null;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  error: null,
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const swaUser = await getSwaUser();
        if (swaUser) {
          setUser(swaUser);
        } else if (import.meta.env.DEV) {
          setUser(getDevUser());
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Authentication failed');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const logout = () => {
    window.location.href = '/.auth/logout';
  };

  return (
    <AuthContext.Provider value={{ user, loading, error, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
