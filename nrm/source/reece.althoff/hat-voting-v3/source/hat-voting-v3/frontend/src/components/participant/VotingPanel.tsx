import { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { castVote } from '../../api';
import { formatDisplayName } from '../../utils/formatDisplayName';

export function VotingPanel() {
  const { serverState, currentUser } = useAppContext();
  const [lockedVotes, setLockedVotes] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});

  if (!serverState) return null;
  const { settings, categories, drawn, votes } = serverState;

  if (!settings.voting_open) return null;

  const myName = currentUser?.userDetails ?? '';
  const drawnNames = drawn.map(d => d.participant_name);

  // drawn_cant_vote: hide entire panel if the current user is drawn
  if (settings.voting_mode === 'drawn_cant_vote' && drawnNames.includes(myName)) {
    return (
      <div className="card">
        <p className="text-muted">You have been drawn and cannot vote in this mode.</p>
      </div>
    );
  }

  // Determine already-cast votes from server state
  const serverVotes: Record<number, string> = {};
  for (const v of votes) {
    if (v.voter_name === myName) {
      serverVotes[v.category_id] = v.voted_for_name;
    }
  }

  const handleVote = async (category_id: number, voted_for_name: string) => {
    try {
      await castVote(category_id, voted_for_name);
      setLockedVotes(prev => ({ ...prev, [category_id]: voted_for_name }));
      setErrors(prev => ({ ...prev, [category_id]: '' }));
    } catch (err: unknown) {
      const e = err as { body?: { error?: string } };
      if (e?.body?.error === 'already_voted') {
        setLockedVotes(prev => ({ ...prev, [category_id]: voted_for_name }));
      } else {
        setErrors(prev => ({ ...prev, [category_id]: 'Failed to record vote. Try again.' }));
      }
    }
  };

  return (
    <div className="card">
      <h3 style={{ marginBottom: '1rem' }}>🗳️ Cast Your Vote</h3>
      {categories.map(cat => {
        const locked = serverVotes[cat.id] ?? lockedVotes[cat.id];
        return (
          <fieldset key={cat.id} style={{ border: '1px solid var(--color-stroke)', borderRadius: 6, padding: '0.75rem', marginBottom: '0.75rem' }}>
            <legend style={{ fontWeight: 600, padding: '0 0.4rem' }}>{cat.name}</legend>
            {locked ? (
              <p style={{ color: 'var(--color-success)', fontWeight: 600 }}>
                ✓ Voted for {formatDisplayName(locked)}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: '0.4rem' }}>
                {drawnNames.map(name => {
                  const isSelf = name === myName;
                  const disabled = settings.voting_mode === 'cant_self_vote' && isSelf;
                  return (
                    <label key={name} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: disabled ? 0.4 : 1 }}>
                      <input
                        type="radio"
                        name={`vote-${cat.id}`}
                        value={name}
                        disabled={disabled}
                        onChange={() => handleVote(cat.id, name)}
                      />
                      {formatDisplayName(name)}{disabled ? ' (you)' : ''}
                    </label>
                  );
                })}
              </div>
            )}
            {errors[cat.id] && <p className="text-error">{errors[cat.id]}</p>}
          </fieldset>
        );
      })}
    </div>
  );
}
