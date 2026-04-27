import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import apiClient from '../services/apiClient';

interface Permissions {
  role: string;
  permissions: string[];
}

interface AuthorizationContextValue {
  role: string;
  permissions: string[];
  loading: boolean;
  can: (action: string, resource?: string) => boolean;
}

const AuthorizationContext = createContext<AuthorizationContextValue>({
  role: '',
  permissions: [],
  loading: true,
  can: () => false,
});

export function useAuthorization(): AuthorizationContextValue {
  return useContext(AuthorizationContext);
}

export function AuthorizationProvider({ children }: { children: ReactNode }) {
  const [perms, setPerms] = useState<Permissions>({ role: '', permissions: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get<Permissions>('/api/me/permissions')
      .then(res => {
        setPerms(res.data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  const can = (action: string, _resource?: string): boolean => {
    if (perms.permissions.includes('*')) return true;
    return perms.permissions.includes(action);
  };

  return (
    <AuthorizationContext.Provider value={{ role: perms.role, permissions: perms.permissions, loading, can }}>
      {children}
    </AuthorizationContext.Provider>
  );
}
