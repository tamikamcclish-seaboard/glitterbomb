import { useState } from 'react';
import { exportCsv, exportRaw } from '../../api';
import { useAppContext } from '../../context/AppContext';
import { formatDisplayName } from '../../utils/formatDisplayName';

export function HistoryTab() {
  const { serverState } = useAppContext();
  const [expanded, setExpanded] = useState<number | null>(null);

  if (!serverState) return <p className="text-muted">Loading…</p>;
  const { history } = serverState;

  const sorted = [...history].sort((a, b) => b.week - a.week);

  return (
    <div>
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
        <button className="btn btn-ghost" onClick={() => exportCsv()}>Export CSV</button>
        <button className="btn btn-ghost" onClick={() => exportRaw()}>Export JSON</button>
      </div>

      {sorted.length === 0 ? (
        <p className="text-muted">No history yet.</p>
      ) : (
        sorted.map(entry => {
          const drawnNames: string[] = JSON.parse(entry.drawn_names) as string[];
          const results = JSON.parse(entry.results) as Record<string, { winner: string | null }>;
          const isOpen = expanded === entry.week;

          return (
            <div key={entry.week} className="card" style={{ marginBottom: '0.75rem' }}>
              <button
                style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                onClick={() => setExpanded(isOpen ? null : entry.week)}
                aria-expanded={isOpen}
              >
                <span style={{ fontWeight: 600 }}>Week {entry.week}</span>
                <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                  {drawnNames.length} drawn · {isOpen ? '▲ Collapse' : '▼ Expand'}
                </span>
              </button>

              {isOpen && (
                <div style={{ marginTop: '0.75rem', borderTop: '1px solid var(--color-stroke)', paddingTop: '0.75rem' }}>
                  <div style={{ marginBottom: '0.6rem' }}>
                    <strong>Drawn:</strong> {drawnNames.map(n => formatDisplayName(n)).join(', ')}
                  </div>
                  <div>
                    <strong>Winners:</strong>
                    <ul style={{ listStyle: 'none', marginTop: '0.4rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      {Object.entries(results).map(([catName, val]) => (
                        <li key={catName} style={{ fontSize: '0.9rem' }}>
                          <span style={{ color: '#6b7280' }}>{catName}:</span>{' '}
                          <span style={{ fontWeight: 600, color: val.winner ? 'var(--color-accent)' : '#6b7280' }}>
                            {val.winner ? formatDisplayName(val.winner) : 'No winner'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
