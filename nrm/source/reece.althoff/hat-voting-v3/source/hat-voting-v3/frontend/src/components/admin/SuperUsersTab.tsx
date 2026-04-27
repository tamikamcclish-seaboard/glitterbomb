import { useState, useEffect } from 'react';
import { getSuperUsers, addSuperUser, deleteSuperUser } from '../../api';
import type { SuperUser } from '../../types';

export function SuperUsersTab() {
  const [users, setUsers] = useState<SuperUser[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    getSuperUsers()
      .then(setUsers)
      .finally(() => setFetching(false));
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newEmail.trim();
    if (!email) { setError('Email is required.'); return; }
    setLoading(true); setError('');
    try {
      const created = await addSuperUser(email);
      setUsers(prev => [...prev, created]);
      setNewEmail('');
    } catch (err: unknown) {
      const e = err as { body?: { error?: string } };
      setError(e?.body?.error === 'already_exists' ? 'This email is already a super user.' : 'Failed to add super user.');
    } finally { setLoading(false); }
  };

  const handleDelete = async (user: SuperUser) => {
    if (user.id === null) return;
    if (!window.confirm(`Remove ${user.email} from super users?`)) return;
    try {
      await deleteSuperUser(user.id);
      setUsers(prev => prev.filter(u => u.id !== user.id));
    } catch {
      alert('Failed to remove super user.');
    }
  };

  if (fetching) return <p className="text-muted">Loading…</p>;

  return (
    <div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h4 style={{ marginBottom: '0.5rem' }}>Add Super User</h4>
        <p className="text-muted" style={{ marginBottom: '0.75rem', fontSize: '0.85rem' }}>
          Super users can access the admin panel without a password. Enter their Entra ID email (e.g. name@seaboardfoods.com).
        </p>
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ flex: 1, minWidth: 200 }}
            type="email"
            placeholder="user@seaboardfoods.com"
            value={newEmail}
            onChange={e => setNewEmail(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Adding…' : 'Add'}
          </button>
        </form>
        {error && <p className="text-error">{error}</p>}
      </div>

      <div className="card">
        <h4 style={{ marginBottom: '0.75rem' }}>Super Users ({users.length})</h4>
        {users.length === 0 ? (
          <p className="text-muted">No super users configured.</p>
        ) : (
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {users.map((u, i) => (
              <li key={u.id ?? `builtin-${i}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <span>
                  {u.email}
                  {u.is_builtin && (
                    <span style={{
                      marginLeft: '0.5rem',
                      background: 'var(--color-accent)',
                      color: '#fff',
                      borderRadius: '999px',
                      padding: '0.1rem 0.5rem',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                    }}>
                      built-in
                    </span>
                  )}
                </span>
                {!u.is_builtin && (
                  <button
                    className="btn btn-danger"
                    style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
                    onClick={() => handleDelete(u)}
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
