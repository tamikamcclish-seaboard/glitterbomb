import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getSwaUser, toCurrentUser, type CurrentUser } from './swaAuth';
import apiClient from '../services/apiClient';

const UserContext = createContext<CurrentUser>({
  displayName: '',
  email: '',
  initials: '',
});

export function useCurrentUser(): CurrentUser {
  return useContext(UserContext);
}

async function resolveUser(): Promise<CurrentUser | null> {
  // Try SWA auth first (production)
  const swaUser = await getSwaUser();
  const current = toCurrentUser(swaUser);
  if (current) return current;

  // Fallback to /api/me for local dev (DevAuthHandler auto-authenticates)
  try {
    const res = await apiClient.get<{ displayName: string; email: string }>('/api/me');
    const { displayName, email } = res.data;
    const parts = displayName.split(' ').filter(Boolean);
    const initials = parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : displayName.slice(0, 2).toUpperCase();
    return { displayName, email, initials };
  } catch {
    return null;
  }
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    resolveUser().then(resolved => {
      if (!resolved) {
        window.location.href = '/.auth/login/aad';
        return;
      }
      setUser(resolved);
      setLoading(false);
    });
  }, []);

  if (loading || !user) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <span style={{ fontSize: 16, color: '#666' }}>Authenticating…</span>
      </div>
    );
  }

  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}
