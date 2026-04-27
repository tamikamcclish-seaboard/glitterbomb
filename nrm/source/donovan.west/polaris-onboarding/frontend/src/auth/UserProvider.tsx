import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getSwaUser, getCachedSwaUser, toCurrentUser, type CurrentUser } from './swaAuth';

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
    async function init() {
      try {
        const swaUser = await getSwaUser();
        const current = toCurrentUser(swaUser);

        if (!current) {
          // User is not authenticated — redirect to SWA login
          console.warn('No SWA user identity found — redirecting to login');
          window.location.href = '/.auth/login/aad?post_login_redirect_uri=' + encodeURIComponent(window.location.pathname);
          return;
        }

        const checkHeaders: HeadersInit = {};
        const swaData = getCachedSwaUser();
        if (swaData) {
          checkHeaders['x-swa-principal-fallback'] = btoa(JSON.stringify(swaData));
        }

        const checkRes = await fetch('/api/v1/allowed-users/me', { headers: checkHeaders });
        if (!checkRes.ok) {
          // Any non-OK response means the user is not in allowed_users — deny access
          console.warn('allowed-users/me returned', checkRes.status);
          setLoading(false);
          return;
        }

        setUser(current);
        setLoading(false);
      } catch (err) {
        console.error('Auth initialization failed', err);
        setLoading(false);
      }
    }

    init();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <span style={{ fontSize: 16, color: '#666' }}>Authenticating…</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <div style={{ textAlign: 'center' }}>
          <h2>Access Denied</h2>
          <p>You are not authorized to use this application.</p>
          <p>Contact your administrator to request access.</p>
        </div>
      </div>
    );
  }

  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}
