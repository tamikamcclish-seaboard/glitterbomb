import { useAppContext } from '../../context/AppContext';
import { formatDisplayName } from '../../utils/formatDisplayName';

export function DrawnPanel() {
  const { serverState } = useAppContext();
  if (!serverState) return null;

  const { drawn } = serverState;

  if (drawn.length === 0) return null;

  return (
    <div className="card">
      <h3 style={{ marginBottom: '0.75rem' }}>🃏 Drawn This Week</h3>
      <ol style={{ paddingLeft: '1.25rem' }}>
        {drawn.map(d => (
          <li key={d.id} style={{ padding: '0.2rem 0' }}>{formatDisplayName(d.participant_name)}</li>
        ))}
      </ol>
    </div>
  );
}
