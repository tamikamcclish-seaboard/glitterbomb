import { useTreeStore } from '../store/tree-store';
import { findNodeById } from '../store/tree-utils';

export function RecentList() {
  const tree = useTreeStore((s) => s.tree);
  const recentIds = useTreeStore((s) => s.recentIds);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);

  const recentNodes = recentIds
    .map((id) => findNodeById(tree, id))
    .filter((n): n is NonNullable<typeof n> => n !== null);

  if (recentNodes.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>🕐</div>
        No recently opened items
      </div>
    );
  }

  const icon = (n: typeof recentNodes[0]) =>
    n.type === 'wiki' ? '📝' : n.type === 'group' ? '📁'
    : n.linkType === 'web' ? '🌐' : n.linkType === 'onedrive' ? '☁️' : '🔗';

  return (
    <div style={{ padding: '8px 0' }}>
      {recentNodes.map((node) => (
        <div
          key={node.id}
          onClick={() => setSelectedId(node.id)}
          style={{
            padding: '6px 16px',
            fontSize: 13,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            color: 'var(--body)',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(2,81,155,0.04)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          <span>{icon(node)}</span>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>
              {node.name}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>
              {new Date(node.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
