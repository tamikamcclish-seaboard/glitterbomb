import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import apiClient from '../services/apiClient';
import { useCurrentUser } from './UserProvider';

interface AuthorizationContextValue {
  permissions: string[];
  loading: boolean;
}

const AuthorizationContext = createContext<AuthorizationContextValue>({
  permissions: [],
  loading: true,
});

export function useAuthorizationContext(): AuthorizationContextValue {
  return useContext(AuthorizationContext);
}

export function AuthorizationProvider({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user.email) return;

    apiClient.get<{ permissions: string[] }>('/api/me/permissions')
      .then(res => {
        setPermissions(res.data.permissions);
        setLoading(false);
      })
      .catch(() => {
        setPermissions([]);
        setLoading(false);
      });
  }, [user.email]);

  return (
    <AuthorizationContext.Provider value={{ permissions, loading }}>
      {children}
    </AuthorizationContext.Provider>
  );
}
