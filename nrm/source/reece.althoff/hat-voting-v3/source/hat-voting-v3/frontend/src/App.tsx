import { useEffect, useState } from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import { useAuth } from './hooks/useAuth';
import { useSocket } from './hooks/useSocket';
import { getMe, getState, adminLogin } from './api';
import { cachePrincipal } from './auth/principalCache';
import { LandingPage } from './pages/LandingPage';
import { AdminPage } from './pages/AdminPage';
import { ParticipantPage } from './pages/ParticipantPage';
import type { TallyPayload } from './types';

function AppInner() {
  const auth = useAuth();
  const { currentView, dispatch, isAdmin } = useAppContext();
  const [tally, setTally] = useState<TallyPayload | null>(null);
  const [adminError, setAdminError] = useState('');

  useSocket(setTally);

  useEffect(() => {
    if (!auth) return;
    cachePrincipal(auth);
    dispatch({ type: 'SET_USER', payload: auth });
    getMe().catch(() => {});
    getState().then(state => dispatch({ type: 'SET_STATE', payload: state })).catch(() => {});
  }, [auth]);

  // Auto-login when view switches to admin-login
  useEffect(() => {
    if (currentView !== 'admin-login') return;
    setAdminError('');
    adminLogin()
      .then(() => {
        dispatch({ type: 'SET_ADMIN', payload: true });
        dispatch({ type: 'SET_VIEW', payload: 'admin' });
      })
      .catch(() => {
        setAdminError('You are not authorized to access the admin panel.');
        setTimeout(() => {
          setAdminError('');
          dispatch({ type: 'SET_VIEW', payload: 'participant' });
        }, 2500);
      });
  }, [currentView]);

  if (auth === undefined) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p>Loading…</p>
      </div>
    );
  }

  if (auth === null) {
    return <LandingPage />;
  }

  // Loading / error state while auto-login is in flight
  if (currentView === 'admin-login') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-page-bg)' }}>
        <div className="card" style={{ maxWidth: 380, width: '90%', padding: '2.5rem', textAlign: 'center' }}>
          {adminError
            ? <p className="text-error" role="alert">{adminError}</p>
            : <p className="text-muted">Signing in to admin…</p>
          }
        </div>
      </div>
    );
  }

  if (currentView === 'admin' && isAdmin) {
    return <AdminPage tally={tally} onLogout={() => setTally(null)} />;
  }

  return (
    <ParticipantPage
      onAdminClick={() => dispatch({ type: 'SET_VIEW', payload: 'admin-login' })}
    />
  );
}

function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}

export default App;
