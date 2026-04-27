import { useTreeStore } from '../store/tree-store';
import { collectAllNodes } from '../store/tree-utils';

export function TimelineView() {
  const tree = useTreeStore((s) => s.tree);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);
  const trackRecent = useTreeStore((s) => s.trackRecent);

  const allNodes = collectAllNodes(tree)
    .filter((n) => n.type !== 'group')
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  if (allNodes.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>📅</div>
        No items yet
      </div>
    );
  }

  // Group by date
  const grouped = new Map<string, typeof allNodes>();
  for (const node of allNodes) {
    const date = new Date(node.updatedAt).toLocaleDateString(undefined, {
      year: 'numeric', month: 'long', day: 'numeric',
    });
    if (!grouped.has(date)) grouped.set(date, []);
    grouped.get(date)!.push(node);
  }

  const icon = (n: typeof allNodes[0]) =>
    n.type === 'wiki' ? '📝' : n.linkType === 'web' ? '🌐'
    : n.linkType === 'onedrive' ? '☁️' : '🔗';

  return (
    <div style={{ padding: '4px 0' }}>
      {[...grouped.entries()].map(([date, nodes]) => (
        <div key={date}>
          <div
            style={{
              padding: '8px 14px 4px',
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--text-faint)',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              position: 'sticky',
              top: 0,
              background: 'var(--page-bg)',
              zIndex: 1,
            }}
          >
            {date}
          </div>
          {nodes.map((node) => (
            <div
              key={node.id}
              onClick={() => { setSelectedId(node.id); trackRecent(node.id); }}
              style={{
                padding: '5px 16px 5px 24px',
                fontSize: 12,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                color: 'var(--body)',
                borderLeft: '2px solid var(--stroke)',
                marginLeft: 20,
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(2,81,155,0.04)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <span style={{ fontSize: 11 }}>{icon(node)}</span>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {node.name}
              </span>
              <span style={{ fontSize: 9, color: 'var(--text-muted)', flexShrink: 0 }}>
                {new Date(node.updatedAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
