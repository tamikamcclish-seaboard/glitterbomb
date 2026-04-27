import { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { drawOne, drawAll, setExcludePreviousWinners, getState, clearHat } from '../../api';
import { formatDisplayName } from '../../utils/formatDisplayName';

export function DrawTab() {
  const { serverState, dispatch } = useAppContext();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (!serverState) return <p className="text-muted">Loading…</p>;

  const { participants, drawn, settings } = serverState;

  const eligiblePool = participants.filter(p => {
    if (!p.in_hat) return false;
    if (settings.exclude_previous_winners && p.manual_previous_winner) return false;
    return true;
  });

  const prevWinnersInPool = settings.exclude_previous_winners
    ? participants.filter(p => p.in_hat && p.manual_previous_winner)
    : [];

  const act = async (fn: () => Promise<unknown>, key: string) => {
    setLoading(key);
    setError('');
    try {
      await fn();
      getState().then(s => dispatch({ type: 'SET_STATE', payload: s })).catch(() => {});
    }
    catch (e: unknown) {
      const err = e as { body?: { message?: string }; message?: string };
      setError(err?.body?.message ?? err?.message ?? 'Error');
    }
    finally { setLoading(null); }
  };

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <button
          className="btn btn-danger"
          disabled={!!loading}
          onClick={() => {
            if (window.confirm('Clear the hat? All participants will be removed. They will automatically re-enter when they open the app.')) {
              act(clearHat, 'clear-hat');
            }
          }}
        >
          {loading === 'clear-hat' ? 'Clearing…' : 'Clear Hat'}
        </button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', userSelect: 'none' }}>
          <input
            type="checkbox"
            checked={settings.exclude_previous_winners}
            onChange={e => act(() => setExcludePreviousWinners(e.target.checked), 'exclude')}
          />
          Exclude previous winners
        </label>
      </div>

      {prevWinnersInPool.length > 0 && (
        <div className="card" style={{ marginBottom: '1rem', borderColor: 'var(--color-warning)' }}>
          <p style={{ fontWeight: 600, color: 'var(--color-warning)', marginBottom: '0.5rem' }}>Excluded from draw:</p>
          <ul style={{ listStyle: 'none', fontSize: '0.9rem' }}>
            {prevWinnersInPool.map(p => <li key={p.id}>{formatDisplayName(p.name)}</li>)}
          </ul>
        </div>
      )}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <p style={{ marginBottom: '0.75rem', fontWeight: 600 }}>
          Eligible pool: {eligiblePool.length} participant{eligiblePool.length !== 1 ? 's' : ''}
        </p>
        <ul style={{ listStyle: 'none', fontSize: '0.9rem', marginBottom: '1rem' }}>
          {eligiblePool.map(p => <li key={p.id}>{formatDisplayName(p.name)}</li>)}
        </ul>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            className="btn btn-primary"
            disabled={eligiblePool.length === 0 || !!loading}
            onClick={() => act(drawOne, 'one')}
          >
            {loading === 'one' ? 'Drawing…' : 'Draw One'}
          </button>
          <button
            className="btn btn-accent"
            disabled={eligiblePool.length === 0 || !!loading}
            onClick={() => act(drawAll, 'all')}
          >
            {loading === 'all' ? 'Drawing…' : 'Draw All'}
          </button>
        </div>
        {error && <p className="text-error" style={{ marginTop: '0.5rem' }}>{error}</p>}
      </div>

      {drawn.length > 0 && (
        <div className="card">
          <h4 style={{ marginBottom: '0.5rem' }}>Drawn this week</h4>
          <ol style={{ paddingLeft: '1.25rem' }}>
            {drawn.map(d => <li key={d.id}>{formatDisplayName(d.participant_name)}</li>)}
          </ol>
        </div>
      )}
    </div>
  );
}
