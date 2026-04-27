import { useState, useEffect } from 'react';
import { useAppContext } from '../../context/AppContext';
import { openVoting, closeVoting, announceWinners, hideWinners, setVotingMode, getState, getTally } from '../../api';
import type { VotingMode, TallyPayload } from '../../types';

interface VotingTabProps {
  tally: TallyPayload | null;
}

const MODES: { value: VotingMode; label: string }[] = [
  { value: 'cant_self_vote',  label: "Can't vote for yourself" },
  { value: 'drawn_cant_vote', label: "Drawn participants can't vote" },
  { value: 'free_vote',       label: 'Free vote (no restrictions)' },
];

export function VotingTab({ tally }: VotingTabProps) {
  const { serverState, dispatch } = useAppContext();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [localTally, setLocalTally] = useState<TallyPayload | null>(tally);

  useEffect(() => {
    getTally().then(result => setLocalTally(result)).catch(() => {});
  }, []);

  useEffect(() => {
    if (tally) setLocalTally(tally);
  }, [tally]);

  if (!serverState) return <p className="text-muted">Loading…</p>;

  const { settings } = serverState;

  const act = async (fn: () => Promise<unknown>, key: string) => {
    setLoading(key);
    setError('');
    try {
      await fn();
      getState().then(s => dispatch({ type: 'SET_STATE', payload: s })).catch(() => {});
    }
    catch (e: unknown) {
      const err = e as { message?: string };
      setError(err?.message ?? 'Error');
    }
    finally { setLoading(null); }
  };

  return (
    <div>
      {/* Voting mode */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h4 style={{ marginBottom: '0.75rem' }}>Voting Mode</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {MODES.map(m => (
            <label key={m.value} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
              <input
                type="radio"
                name="voting-mode"
                value={m.value}
                checked={settings.voting_mode === m.value}
                onChange={() => act(() => setVotingMode(m.value), `mode-${m.value}`)}
              />
              {m.label}
            </label>
          ))}
        </div>
      </div>

      {/* Voting controls */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h4 style={{ marginBottom: '0.75rem' }}>Controls</h4>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <button
            className="btn btn-primary"
            disabled={settings.voting_open || !!loading}
            onClick={() => act(openVoting, 'open')}
          >
            Open Voting
          </button>
          <button
            className="btn btn-ghost"
            disabled={!settings.voting_open || !!loading}
            onClick={() => act(closeVoting, 'close')}
          >
            Close Voting
          </button>
          <button
            className="btn btn-accent"
            disabled={settings.voting_open || settings.winners_announced || !!loading}
            onClick={() => act(announceWinners, 'announce')}
          >
            Announce Winners
          </button>
          <button
            className="btn btn-ghost"
            disabled={!settings.winners_announced || !!loading}
            onClick={() => act(hideWinners, 'hide')}
          >
            Hide Winners
          </button>
        </div>
        {error && <p className="text-error" style={{ marginTop: '0.5rem' }}>{error}</p>}
        <p style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: '#6b7280' }}>
          Status: {settings.voting_open ? '🟢 Open' : '🔴 Closed'} · Winners: {settings.winners_announced ? '✅ Announced' : '⏳ Hidden'}
        </p>
      </div>

      {/* Live tally */}
      {localTally && (
        <div className="card">
          <h4 style={{ marginBottom: '0.75rem' }}>
            Live Tally
            <span style={{ marginLeft: '0.75rem', fontSize: '0.8rem', color: '#6b7280' }}>
              {localTally.participation.voted}/{localTally.participation.eligible} voted
            </span>
          </h4>
          {Object.entries(localTally.tally).map(([catName, votes]) => (
            <div key={catName} style={{ marginBottom: '0.75rem' }}>
              <div style={{ fontWeight: 600, marginBottom: '0.3rem' }}>{catName}</div>
              {Object.entries(votes)
                .sort(([, a], [, b]) => b - a)
                .map(([name, count]) => (
                  <div key={name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', padding: '0.15rem 0' }}>
                    <span>{name}</span>
                    <span style={{ fontWeight: 600 }}>{count}</span>
                  </div>
                ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
