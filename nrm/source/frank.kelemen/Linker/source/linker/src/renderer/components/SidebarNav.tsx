import { useTreeStore } from '../store/tree-store';

const navItems = [
  { mode: 'tree' as const, icon: '📂', label: 'All Links' },
  { mode: 'recent' as const, icon: '🕐', label: 'Recent' },
  { mode: 'tags' as const, icon: '🏷️', label: 'Tags' },
  { mode: 'templates' as const, icon: '📋', label: 'Templates' },
  { mode: 'timeline' as const, icon: '📅', label: 'Timeline' },
  { mode: 'schemas' as const, icon: '⚙️', label: 'Schemas' },
  { mode: 'connectors' as const, icon: '🔗', label: 'Connectors' },
  { mode: 'appattrs' as const, icon: '🏢', label: 'App Attrs' },
  { mode: 'trash' as const, icon: '🗑️', label: 'Trash' },
] as const;

export function SidebarNav() {
  const viewMode = useTreeStore((s) => s.viewMode);
  const setViewMode = useTreeStore((s) => s.setViewMode);
  const trash = useTreeStore((s) => s.trash);

  return (
    <div
      style={{
        display: 'flex',
        gap: 2,
        padding: '6px 10px',
        borderBottom: '1px solid var(--stroke)',
        background: 'var(--header-bg)',
        flexWrap: 'wrap',
      }}
    >
      {navItems.map(({ mode, icon, label }) => (
        <button
          key={mode}
          onClick={() => setViewMode(mode)}
          title={label}
          style={{
            background: viewMode === mode ? 'var(--primary)' : 'transparent',
            color: viewMode === mode ? '#fff' : 'var(--text-tertiary)',
            border: 'none',
            borderRadius: 4,
            padding: '3px 8px',
            fontSize: 11,
            cursor: 'pointer',
            fontFamily: "'Lato', sans-serif",
            fontWeight: viewMode === mode ? 700 : 400,
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            position: 'relative',
          }}
        >
          <span style={{ fontSize: 12 }}>{icon}</span>
          {label}
          {mode === 'trash' && trash.length > 0 && (
            <span
              style={{
                background: 'var(--error)',
                color: '#fff',
                fontSize: 9,
                borderRadius: 8,
                padding: '0 4px',
                fontWeight: 700,
                marginLeft: 2,
              }}
            >
              {trash.length}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
