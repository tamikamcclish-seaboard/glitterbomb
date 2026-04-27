import { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { markPreviousWinner, unmarkPreviousWinner, getState } from '../../api';
import { formatDisplayName } from '../../utils/formatDisplayName';

export function WinnersTab() {
  const { serverState, dispatch } = useAppContext();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState<number | ''>('');

  if (!serverState) return <p className="text-muted">Loading…</p>;

  const { participants, history } = serverState;

  const flagged = [...participants]
    .filter(p => p.manual_previous_winner === 1)
    .sort((a, b) => a.name.localeCompare(b.name));

  const unflagged = [...participants]
    .filter(p => p.manual_previous_winner === 0)
    .sort((a, b) => a.name.localeCompare(b.name));

  const act = async (fn: () => Promise<unknown>, key: string) => {
    setLoading(key);
    setError('');
    try {
      await fn();
      getState().then(s => dispatch({ type: 'SET_STATE', payload: s })).catch(() => {});
    } catch (e: unknown) {
      const err = e as { body?: { message?: string }; message?: string };
      setError(err?.body?.message ?? err?.message ?? 'Error');
    } finally {
      setLoading(null);
    }
  };

  const handleAdd = () => {
    if (selectedId === '') return;
    const id = selectedId as number;
    act(() => markPreviousWinner(id), `add-${id}`).then(() => setSelectedId('')).catch(() => {});
  };

  // Derive deduplicated winner names from history results
  const historyWinnerNames = (() => {
    const names = new Set<string>();
    for (const entry of history) {
      try {
        const results = JSON.parse(entry.results) as Record<string, { winner: string | null }>;
        for (const val of Object.values(results)) {
          if (val.winner) names.add(val.winner);
        }
      } catch {
        // malformed entry — skip
      }
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  })();

  return (
    <div>
      {/* Section 1 — Manually Flagged Winners */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h4 style={{ marginBottom: '0.75rem' }}>Manually Flagged Winners</h4>

        {flagged.length === 0 ? (
          <p className="text-muted" style={{ marginBottom: '0.75rem' }}>No participants are manually flagged as winners.</p>
        ) : (
          <ul style={{ listStyle: 'none', marginBottom: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {flagged.map(p => (
              <li
                key={p.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.4rem 0.5rem',
                  borderBottom: '1px solid var(--color-stroke)',
                  fontSize: '0.9rem',
                }}
              >
                <span>🏆 {formatDisplayName(p.name)}</span>
                <button
                  className="btn btn-ghost"
                  style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
                  disabled={loading === `remove-${p.id}`}
                  onClick={() => act(() => unmarkPreviousWinner(p.id), `remove-${p.id}`)}
                >
                  {loading === `remove-${p.id}` ? 'Removing…' : 'Remove'}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div style={{ borderTop: '1px solid var(--color-stroke)', paddingTop: '0.75rem' }}>
          <h5 style={{ marginBottom: '0.5rem', fontSize: '0.9rem' }}>Add Winner</h5>
          {unflagged.length === 0 ? (
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>All participants are already flagged as winners.</p>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                className="input"
                style={{ flex: 1, minWidth: 180 }}
                value={selectedId}
                onChange={e => setSelectedId(e.target.value === '' ? '' : Number(e.target.value))}
                aria-label="Select participant to flag as winner"
              >
                <option value="">— Select participant —</option>
                {unflagged.map(p => (
                  <option key={p.id} value={p.id}>
                    {formatDisplayName(p.name)}
                  </option>
                ))}
              </select>
              <button
                className="btn btn-primary"
                disabled={selectedId === '' || !!loading}
                onClick={handleAdd}
              >
                {loading?.startsWith('add-') ? 'Adding…' : 'Add'}
              </button>
            </div>
          )}
        </div>

        {error && <p className="text-error" style={{ marginTop: '0.5rem' }}>{error}</p>}
      </div>

      {/* Section 2 — Winners from History */}
      <div className="card">
        <h4 style={{ marginBottom: '0.25rem' }}>Winners from History</h4>
        <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '0.75rem' }}>
          Auto-populated from draw history — read-only.
        </p>
        {historyWinnerNames.length === 0 ? (
          <p className="text-muted">No draw history recorded yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.9rem' }}>
            {historyWinnerNames.map(name => (
              <li
                key={name}
                style={{
                  padding: '0.3rem 0.5rem',
                  borderBottom: '1px solid var(--color-stroke)',
                  color: 'var(--color-text)',
                }}
              >
                {formatDisplayName(name)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
