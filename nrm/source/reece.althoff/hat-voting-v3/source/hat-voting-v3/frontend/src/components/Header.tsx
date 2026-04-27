import { useAppContext } from '../context/AppContext';
import { formatDisplayName } from '../utils/formatDisplayName';

interface HeaderProps {
  onAdminClick: () => void;
}

export function Header({ onAdminClick }: HeaderProps) {
  const { serverState, currentUser, isAdmin } = useAppContext();
  const week = serverState?.settings.current_week ?? '—';

  return (
    <header style={{
      background: 'var(--color-header-bg)',
      borderBottom: '1px solid var(--color-stroke)',
      padding: '0.75rem 1.25rem',
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
      flexWrap: 'wrap',
    }}>
      <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--color-primary)', flex: 1 }}>
        🐷 HAT Voting
        <span style={{
          marginLeft: '0.5rem',
          background: 'var(--color-primary)',
          color: '#fff',
          borderRadius: '999px',
          padding: '0.1rem 0.6rem',
          fontSize: '0.75rem',
          fontWeight: 600,
        }}>
          Week {week}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.85rem' }}>
        {currentUser && (
          <span style={{ color: 'var(--color-body)' }}>{formatDisplayName(currentUser.userDetails)}</span>
        )}
        {!isAdmin && (
          <button className="btn btn-ghost" style={{ fontSize: '0.8rem', padding: '0.3rem 0.75rem' }} onClick={onAdminClick}>
            Admin
          </button>
        )}
        <a href="/.auth/logout" style={{ color: 'var(--color-error)', textDecoration: 'none', fontWeight: 600 }}>
          Sign out
        </a>
      </div>
    </header>
  );
}
