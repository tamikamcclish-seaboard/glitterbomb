import { useAppContext } from '../../context/AppContext';
import { formatDisplayName } from '../../utils/formatDisplayName';

export function WinnersPanel() {
  const { serverState } = useAppContext();
  if (!serverState) return null;

  const { settings, votes, categories } = serverState;
  if (!settings.winners_announced) return null;

  // Compute winners from votes in state (same logic as server)
  const tally: Record<number, Record<string, number>> = {};
  for (const v of votes) {
    if (!tally[v.category_id]) tally[v.category_id] = {};
    tally[v.category_id]![v.voted_for_name] = (tally[v.category_id]![v.voted_for_name] ?? 0) + 1;
  }

  return (
    <div className="card" style={{ border: '2px solid var(--color-accent)' }}>
      <h3 style={{ marginBottom: '1rem', color: 'var(--color-accent)' }}>🏆 Winners</h3>
      {categories.map(cat => {
        const catTally = tally[cat.id] ?? {};
        const maxVotes = Math.max(0, ...Object.values(catTally));
        const winner = maxVotes > 0
          ? Object.entries(catTally)
              .filter(([, c]) => c === maxVotes)
              .map(([n]) => n)
              .sort()[0]
          : null;
        return (
          <div key={cat.id} style={{ marginBottom: '0.75rem' }}>
            <div style={{ fontWeight: 600 }}>{cat.name}</div>
            <div style={{ color: winner ? 'var(--color-accent)' : '#6b7280', fontSize: '1.1rem' }}>
              {winner ? `🥓 ${formatDisplayName(winner)}` : 'No votes cast'}
              {winner && maxVotes > 0 && (
                <span style={{ fontSize: '0.8rem', color: '#6b7280', marginLeft: '0.5rem' }}>
                  ({maxVotes} vote{maxVotes !== 1 ? 's' : ''})
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
