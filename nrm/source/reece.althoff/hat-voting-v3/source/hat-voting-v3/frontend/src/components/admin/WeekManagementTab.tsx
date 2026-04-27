import { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { closeWeek, resetWeek, wipeWeek } from '../../api';
import { ConfirmModal } from '../ConfirmModal';

export function WeekManagementTab() {
  const { serverState } = useAppContext();
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [wipeConfirmed, setWipeConfirmed] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (!serverState) return <p className="text-muted">Loading…</p>;

  const { settings, drawn, categories, votes } = serverState;

  // Build close-week modal summary
  const drawnNames = drawn.map(d => d.participant_name);

  // Per-category winners summary for display in modal
  const tallyMap: Record<number, Record<string, number>> = {};
  for (const v of votes) {
    if (!tallyMap[v.category_id]) tallyMap[v.category_id] = {};
    tallyMap[v.category_id]![v.voted_for_name] = (tallyMap[v.category_id]![v.voted_for_name] ?? 0) + 1;
  }
  const winnerLines = categories.map(cat => {
    const catTally = tallyMap[cat.id] ?? {};
    const maxVotes = Math.max(0, ...Object.values(catTally));
    const winner = maxVotes > 0
      ? Object.entries(catTally).filter(([, c]) => c === maxVotes).map(([n]) => n).sort()[0]
      : 'No votes';
    return `${cat.name}: ${winner}`;
  });
  const modalMessage = [
    `Week ${settings.current_week}`,
    `Drawn: ${drawnNames.join(', ') || 'None'}`,
    '',
    'Winners:',
    ...winnerLines,
  ].join('\n');

  const act = async (fn: () => Promise<unknown>, key: string) => {
    setLoading(key); setError('');
    try { await fn(); }
    catch (e: unknown) {
      const err = e as { body?: { message?: string }; message?: string };
      setError(err?.body?.message ?? err?.message ?? 'Error');
    }
    finally { setLoading(null); }
  };

  return (
    <div>
      <ConfirmModal
        open={showCloseModal}
        title={`Close Week ${settings.current_week}`}
        message={modalMessage}
        confirmLabel="Close Week"
        onConfirm={async () => {
          setShowCloseModal(false);
          await act(closeWeek, 'close');
        }}
        onCancel={() => setShowCloseModal(false)}
      />

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h4 style={{ marginBottom: '0.5rem' }}>Close Week & Advance</h4>
        <p className="text-muted" style={{ marginBottom: '0.75rem', fontSize: '0.9rem' }}>
          Records results to history, increments week to {settings.current_week + 1}, and resets the round.
        </p>
        <button
          className="btn btn-primary"
          disabled={drawn.length === 0 || !!loading}
          onClick={() => setShowCloseModal(true)}
        >
          {loading === 'close' ? 'Closing…' : 'Close Week'}
        </button>
        {drawn.length === 0 && <p className="text-muted" style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>No participants drawn yet.</p>}
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <h4 style={{ marginBottom: '0.5rem' }}>Reset Week</h4>
        <p className="text-muted" style={{ marginBottom: '0.75rem', fontSize: '0.9rem' }}>
          Clears drawn list and votes without saving to history.
        </p>
        <button
          className="btn btn-ghost"
          disabled={!!loading}
          onClick={async () => {
            if (window.confirm('Reset this week? Drawn list and votes will be cleared with no history entry.')) {
              await act(resetWeek, 'reset');
            }
          }}
        >
          {loading === 'reset' ? 'Resetting…' : 'Reset Week'}
        </button>
      </div>

      <div className="card" style={{ borderColor: 'var(--color-error)' }}>
        <h4 style={{ marginBottom: '0.5rem', color: 'var(--color-error)' }}>⚠️ Full Wipe</h4>
        <p className="text-muted" style={{ marginBottom: '0.75rem', fontSize: '0.9rem' }}>
          Deletes all history, drawn, and votes. Resets week to 1. This cannot be undone.
        </p>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={wipeConfirmed}
            onChange={e => setWipeConfirmed(e.target.checked)}
          />
          I understand this will permanently delete all data
        </label>
        <button
          className="btn btn-danger"
          disabled={!wipeConfirmed || !!loading}
          onClick={async () => {
            if (window.confirm('FINAL WARNING: This will delete ALL history. Are you sure?')) {
              await act(wipeWeek, 'wipe');
              setWipeConfirmed(false);
            }
          }}
        >
          {loading === 'wipe' ? 'Wiping…' : 'Full Wipe'}
        </button>
        {error && <p className="text-error" style={{ marginTop: '0.5rem' }}>{error}</p>}
      </div>
    </div>
  );
}
