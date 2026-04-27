import { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { addParticipant, deleteParticipant, returnParticipant, markPreviousWinner, unmarkPreviousWinner } from '../../api';
import { StatusBadge, getParticipantStatus } from '../StatusBadge';
import { formatDisplayName } from '../../utils/formatDisplayName';

export function ParticipantsTab() {
  const { serverState } = useAppContext();

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [addError, setAddError] = useState('');
  const [addLoading, setAddLoading] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) { setAddError('Name is required.'); return; }

    setAddLoading(true); setAddError('');
    try {
      await addParticipant(name, newEmail.trim() || undefined);
      setNewName('');
      setNewEmail('');
    } catch (err: unknown) {
      const e = err as { body?: { error?: string } };
      if (e?.body?.error === 'name_taken') setAddError('A participant with that name already exists.');
      else if (e?.body?.error === 'email_taken') setAddError('A participant with that email is already registered.');
      else setAddError('Failed to add participant.');
    } finally { setAddLoading(false); }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Remove participant "${name}"? This cannot be undone.`)) return;
    try { await deleteParticipant(id); }
    catch { alert('Failed to delete participant.'); }
  };

  if (!serverState) return <p className="text-muted">Loading…</p>;
  const { participants, drawn } = serverState;
  const sorted = [...participants].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h4 style={{ marginBottom: '0.75rem' }}>Add Participant</h4>
        <form onSubmit={handleAdd}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <input
              className="input"
              placeholder="Full name"
              value={newName}
              onChange={e => { setNewName(e.target.value); setAddError(''); }}
              autoComplete="off"
            />
            <input
              className="input"
              type="email"
              placeholder="Company email (optional — links account on first login)"
              value={newEmail}
              onChange={e => { setNewEmail(e.target.value); setAddError(''); }}
              autoComplete="off"
            />
            <div>
              <button type="submit" className="btn btn-primary" disabled={addLoading}>
                {addLoading ? 'Adding…' : 'Add Participant'}
              </button>
            </div>
          </div>
        </form>
        {addError && <p className="text-error" style={{ marginTop: '0.5rem' }}>{addError}</p>}
      </div>

      <div className="card">
        <h4 style={{ marginBottom: '0.75rem' }}>Participants ({participants.length})</h4>
        {sorted.length === 0 ? (
          <p className="text-muted">No participants yet.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--color-stroke)' }}>
                <th style={{ textAlign: 'left', padding: '0.4rem 0.5rem' }}>Name</th>
                <th style={{ textAlign: 'left', padding: '0.4rem 0.5rem' }}>Status</th>
                <th style={{ textAlign: 'right', padding: '0.4rem 0.5rem' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(p => {
                const status = getParticipantStatus(p, drawn);
                const isDrawn = status === 'drawn';
                return (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--color-stroke)' }}>
                    <td style={{ padding: '0.5rem' }}>
                      {formatDisplayName(p.name)}
                      {!!p.manual_previous_winner && (
                        <span title="Manually flagged as previous winner" style={{ marginLeft: '0.4rem', fontSize: '0.75rem' }}>🏆</span>
                      )}
                    </td>
                    <td style={{ padding: '0.5rem' }}>
                      <StatusBadge participant={p} drawn={drawn} />
                    </td>
                    <td style={{ padding: '0.5rem', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        {isDrawn && (
                          <button
                            className="btn btn-ghost"
                            style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
                            onClick={() => returnParticipant(p.id)}
                          >
                            Return
                          </button>
                        )}
                        {!p.manual_previous_winner ? (
                          <button
                            className="btn btn-ghost"
                            style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
                            onClick={() => markPreviousWinner(p.id)}
                          >
                            Mark Winner
                          </button>
                        ) : (
                          <button
                            className="btn btn-ghost"
                            style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
                            onClick={() => unmarkPreviousWinner(p.id)}
                          >
                            Unmark Winner
                          </button>
                        )}
                        <button
                          className="btn btn-danger"
                          style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
                          onClick={() => handleDelete(p.id, formatDisplayName(p.name))}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
