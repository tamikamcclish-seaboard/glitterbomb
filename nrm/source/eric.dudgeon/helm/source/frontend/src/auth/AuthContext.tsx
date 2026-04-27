import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getSWAUser, logoutRedirect, type SWAClientPrincipal } from './swaAuth';

export interface HelmUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  segmentId: number | null;
  isAdmin: boolean;
}

interface AuthContextType {
  swaUser: SWAClientPrincipal | null;
  helmUser: HelmUser | null;
  loading: boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  swaUser: null,
  helmUser: null,
  loading: true,
  logout: logoutRedirect,
});

export function useAuth() {
  return useContext(AuthContext);
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [swaUser, setSwaUser] = useState<SWAClientPrincipal | null>(null);
  const [helmUser, setHelmUser] = useState<HelmUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      // Step 1: Get SWA identity
      const principal = await getSWAUser();
      setSwaUser(principal);

      if (!principal) {
        setLoading(false);
        return;
      }

      // Step 2: Resolve to HELM user via backend
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setHelmUser(data);
        }
      } catch {
        // Backend may not be ready yet — that's OK during dev
        console.warn('Could not fetch HELM user profile');
      }

      setLoading(false);
    }
    init();
  }, []);

  return (
    <AuthContext.Provider value={{ swaUser, helmUser, loading, logout: logoutRedirect }}>
      {children}
    </AuthContext.Provider>
  );
}
