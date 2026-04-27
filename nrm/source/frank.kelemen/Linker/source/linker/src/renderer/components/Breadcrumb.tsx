import { useTreeStore } from '../store/tree-store';
import { getAncestorPath } from '../store/tree-utils';

export function Breadcrumb() {
  const tree = useTreeStore((s) => s.tree);
  const selectedId = useTreeStore((s) => s.selectedId);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);

  if (!selectedId) return null;

  const path = getAncestorPath(tree, selectedId);
  if (path.length <= 1) return null;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: '6px 20px',
        fontSize: 11,
        color: 'var(--text-faint)',
        borderBottom: '1px solid var(--stroke)',
        background: 'var(--surface-raised)',
        flexWrap: 'wrap',
        flexShrink: 0,
      }}
    >
      {path.map((node, i) => (
        <span key={node.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {i > 0 && <span style={{ color: 'var(--text-dim)' }}>›</span>}
          <button
            onClick={() => setSelectedId(node.id)}
            style={{
              background: 'none',
              border: 'none',
              cursor: i < path.length - 1 ? 'pointer' : 'default',
              padding: '1px 4px',
              borderRadius: 3,
              fontSize: 11,
              fontFamily: "'Lato', sans-serif",
              color: i < path.length - 1 ? 'var(--primary)' : 'var(--text-secondary)',
              fontWeight: i === path.length - 1 ? 600 : 400,
            }}
            onMouseEnter={(e) => { if (i < path.length - 1) e.currentTarget.style.background = 'rgba(2,81,155,0.06)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
          >
            {node.name}
          </button>
        </span>
      ))}
    </div>
  );
}
