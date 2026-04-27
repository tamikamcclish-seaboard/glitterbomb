import { useTreeStore } from '../store/tree-store';
import { collectAllNodes } from '../store/tree-utils';

export function PinnedSection() {
  const tree = useTreeStore((s) => s.tree);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);
  const trackRecent = useTreeStore((s) => s.trackRecent);

  const pinned = collectAllNodes(tree).filter((n) => n.pinned);
  if (pinned.length === 0) return null;

  const icon = (n: typeof pinned[0]) =>
    n.type === 'wiki' ? '📝' : n.type === 'group' ? '📁'
    : n.linkType === 'web' ? '🌐' : n.linkType === 'onedrive' ? '☁️' : '🔗';

  return (
    <div style={{ borderBottom: '1px solid var(--stroke)', padding: '6px 0' }}>
      <div
        style={{
          fontSize: 9,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 1,
          color: 'var(--text-faint)',
          padding: '2px 16px 4px',
        }}
      >
        ⭐ Pinned
      </div>
      {pinned.map((node) => (
        <div
          key={node.id}
          onClick={() => { setSelectedId(node.id); trackRecent(node.id); }}
          style={{
            padding: '4px 16px',
            fontSize: 12,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            color: 'var(--body)',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(2,81,155,0.04)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          <span style={{ fontSize: 11 }}>{icon(node)}</span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {node.name}
          </span>
        </div>
      ))}
    </div>
  );
}
