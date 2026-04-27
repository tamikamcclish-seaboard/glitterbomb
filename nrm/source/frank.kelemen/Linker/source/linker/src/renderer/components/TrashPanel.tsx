import { useTreeStore } from '../store/tree-store';
import { SecondaryButton } from './ui/SecondaryButton';

export function TrashPanel() {
  const trash = useTreeStore((s) => s.trash);
  const restoreFromTrash = useTreeStore((s) => s.restoreFromTrash);
  const emptyTrash = useTreeStore((s) => s.emptyTrash);

  if (trash.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>🗑️</div>
        Trash is empty
      </div>
    );
  }

  const icon = (n: typeof trash[0]) =>
    n.type === 'wiki' ? '📝' : n.type === 'group' ? '📁'
    : n.linkType === 'web' ? '🌐' : n.linkType === 'onedrive' ? '☁️' : '🔗';

  return (
    <div style={{ padding: '8px 0' }}>
      <div style={{ padding: '2px 14px 8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {trash.length} deleted item{trash.length !== 1 ? 's' : ''}
        </span>
        <SecondaryButton
          onClick={emptyTrash}
          style={{ padding: '2px 10px', fontSize: 10, color: 'var(--error)', borderColor: 'var(--error)' }}
        >
          Empty Trash
        </SecondaryButton>
      </div>
      {trash.map((node) => (
        <div
          key={node.id}
          style={{
            padding: '5px 16px',
            fontSize: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            color: 'var(--text-tertiary)',
          }}
        >
          <span style={{ fontSize: 11 }}>{icon(node)}</span>
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {node.name}
          </span>
          <span style={{ fontSize: 9, color: 'var(--text-muted)', flexShrink: 0 }}>
            {node.deletedAt ? new Date(node.deletedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}
          </span>
          <button
            onClick={() => restoreFromTrash(node.id)}
            title="Restore"
            style={{
              background: 'none',
              border: '1px solid var(--stroke)',
              borderRadius: 4,
              cursor: 'pointer',
              padding: '1px 6px',
              fontSize: 10,
              color: 'var(--success)',
              fontFamily: "'Lato', sans-serif",
            }}
          >
            ↩ Restore
          </button>
        </div>
      ))}
    </div>
  );
}
