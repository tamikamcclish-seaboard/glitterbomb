import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getSwaUser, toCurrentUser, type CurrentUser } from './swaAuth';

const UserContext = createContext<CurrentUser>({
  displayName: '',
  email: '',
  initials: '',
});

export function useCurrentUser(): CurrentUser {
  return useContext(UserContext);
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSwaUser().then(swaUser => {
      const current = toCurrentUser(swaUser);
      if (!current) {
        window.location.href = '/.auth/login/aad';
        return;
      }
      setUser(current);
      setLoading(false);
    });
  }, []);

  if (loading || !user) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <span style={{ fontSize: 16, color: '#666' }}>AuthenticatingΓÇª</span>
      </div>
    );
  }

  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}
