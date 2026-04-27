import { useState } from 'react';
import { useTreeStore } from '../store/tree-store';
import { useFilteredTree } from '../store/selectors';
import { searchWithSnippets } from '../store/tree-utils';

export function SearchBar() {
  const searchQuery = useTreeStore((s) => s.searchQuery);
  const setSearchQuery = useTreeStore((s) => s.setSearchQuery);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);
  const trackRecent = useTreeStore((s) => s.trackRecent);
  const tree = useTreeStore((s) => s.tree);
  const { matchCount } = useFilteredTree();
  const hasQuery = searchQuery.trim().length > 0;
  const [focused, setFocused] = useState(false);

  const snippets = hasQuery ? searchWithSnippets(tree, searchQuery.trim()) : [];
  const showDropdown = focused && snippets.length > 0;

  const icon = (n: typeof snippets[0]['node']) =>
    n.type === 'wiki' ? '📝' : n.type === 'group' ? '📁'
    : n.linkType === 'web' ? '🌐' : n.linkType === 'onedrive' ? '☁️' : '🔗';

  // Highlight query in snippet text
  const highlight = (text: string) => {
    if (!searchQuery.trim()) return text;
    const esc = searchQuery.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${esc})`, 'gi');
    const parts = text.split(regex);
    return parts.map((p, i) =>
      regex.test(p) ? <mark key={i} style={{ background: 'rgba(240,104,46,0.25)', borderRadius: 2, padding: '0 1px' }}>{p}</mark> : p,
    );
  };

  return (
    <div
      style={{
        padding: '12px 14px',
        borderBottom: '1px solid var(--stroke)',
        background: 'var(--header-bg)',
        position: 'relative',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          background: 'var(--surface)',
          border: '1.5px solid var(--stroke)',
          borderRadius: 8,
          padding: '0 10px',
          transition: 'border-color 0.2s var(--ease), box-shadow 0.2s var(--ease)',
        }}
      >
        <span style={{ color: 'var(--text-tertiary)', fontSize: 20 }}>🔍</span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 200)}
          placeholder="Search links..."
          aria-label="Search links"
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            fontFamily: "'Lato', sans-serif",
            fontSize: 13,
            padding: '8px 10px',
            background: 'transparent',
            color: 'var(--body)',
          }}
        />
        {hasQuery && (
          <>
            <span
              aria-live="polite"
              style={{ fontSize: 11, color: 'var(--text-tertiary)', marginRight: 4, whiteSpace: 'nowrap' }}
            >
              {matchCount} result{matchCount !== 1 ? 's' : ''}
            </span>
            <button
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-tertiary)',
                fontSize: 16,
                lineHeight: 1,
                padding: 2,
              }}
            >
              ✕
            </button>
          </>
        )}
      </div>
      {/* Search results with snippets */}
      {showDropdown && (
        <div
          style={{
            position: 'absolute',
            left: 14,
            right: 14,
            top: '100%',
            zIndex: 30,
            background: 'var(--surface)',
            border: '1px solid var(--stroke)',
            borderRadius: 8,
            boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
            maxHeight: 320,
            overflowY: 'auto',
          }}
        >
          {snippets.slice(0, 20).map((sr) => (
            <div
              key={sr.node.id}
              onMouseDown={(e) => {
                e.preventDefault();
                setSelectedId(sr.node.id);
                trackRecent(sr.node.id);
                setFocused(false);
              }}
              style={{
                padding: '8px 12px',
                cursor: 'pointer',
                borderBottom: '1px solid var(--divider)',
                fontSize: 12,
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(2,81,155,0.04)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                <span style={{ fontSize: 11 }}>{icon(sr.node)}</span>
                <span>{highlight(sr.node.name)}</span>
                <span style={{ fontSize: 9, color: 'var(--text-muted)', marginLeft: 'auto' }}>{sr.matchField}</span>
              </div>
              {sr.matchField !== 'name' && (
                <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 2, lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                  {highlight(sr.snippet)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
