import { useAppContext } from '../../context/AppContext';
import { StatusBadge } from '../StatusBadge';
import { formatDisplayName } from '../../utils/formatDisplayName';

export function PoolPanel() {
  const { serverState } = useAppContext();
  if (!serverState) return null;

  const { participants, drawn, settings } = serverState;

  // Show only participants currently in the hat
  const inPool = participants
    .filter(p => p.in_hat)
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="card">
      <h3 style={{ marginBottom: '0.75rem' }}>
        🎩 In the Hat
        <span style={{ marginLeft: '0.5rem', fontSize: '0.85rem', color: '#6b7280' }}>
          ({inPool.length} participant{inPool.length !== 1 ? 's' : ''})
        </span>
      </h3>
      {inPool.length === 0 ? (
        <p className="text-muted">No participants in the hat.</p>
      ) : (
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          {inPool.map(p => (
            <li key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>{formatDisplayName(p.name)}</span>
              {!!p.manual_previous_winner && settings.exclude_previous_winners && (
                <StatusBadge participant={p} drawn={drawn} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
