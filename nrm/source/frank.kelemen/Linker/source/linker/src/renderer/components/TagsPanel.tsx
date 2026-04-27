import { useTreeStore } from '../store/tree-store';
import { collectAllTags, collectNodesByTag } from '../store/tree-utils';

export function TagsPanel() {
  const tree = useTreeStore((s) => s.tree);
  const tagFilter = useTreeStore((s) => s.tagFilter);
  const setTagFilter = useTreeStore((s) => s.setTagFilter);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);
  const trackRecent = useTreeStore((s) => s.trackRecent);

  const allTags = collectAllTags(tree);
  const sorted = [...allTags.entries()].sort((a, b) => b[1] - a[1]);

  if (sorted.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>🏷️</div>
        No tags yet. Add tags to your links and pages.
      </div>
    );
  }

  const filteredNodes = tagFilter ? collectNodesByTag(tree, tagFilter) : [];

  const icon = (n: typeof filteredNodes[0]) =>
    n.type === 'wiki' ? '📝' : n.type === 'group' ? '📁'
    : n.linkType === 'web' ? '🌐' : n.linkType === 'onedrive' ? '☁️' : '🔗';

  return (
    <div style={{ padding: '8px 0' }}>
      {/* Tag cloud */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '4px 12px 10px' }}>
        {tagFilter && (
          <button
            onClick={() => setTagFilter(null)}
            style={{
              background: 'var(--stroke)',
              color: 'var(--text-secondary)',
              border: 'none',
              borderRadius: 10,
              padding: '3px 10px',
              fontSize: 11,
              cursor: 'pointer',
              fontFamily: "'Lato', sans-serif",
            }}
          >
            ✕ Clear
          </button>
        )}
        {sorted.map(([tag, count]) => (
          <button
            key={tag}
            onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
            style={{
              background: tagFilter === tag ? 'var(--primary)' : 'rgba(156,39,176,0.08)',
              color: tagFilter === tag ? '#fff' : 'var(--tag-text)',
              border: 'none',
              borderRadius: 10,
              padding: '3px 10px',
              fontSize: 11,
              cursor: 'pointer',
              fontWeight: 600,
              fontFamily: "'Lato', sans-serif",
            }}
          >
            {tag} <span style={{ opacity: 0.6 }}>({count})</span>
          </button>
        ))}
      </div>

      {/* Filtered items */}
      {tagFilter && (
        <div style={{ borderTop: '1px solid var(--stroke)' }}>
          <div
            style={{
              padding: '6px 14px',
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--text-faint)',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            {filteredNodes.length} item{filteredNodes.length !== 1 ? 's' : ''} tagged "{tagFilter}"
          </div>
          {filteredNodes.map((node) => (
            <div
              key={node.id}
              onClick={() => { setSelectedId(node.id); trackRecent(node.id); }}
              style={{
                padding: '5px 16px',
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
      )}
    </div>
  );
}
