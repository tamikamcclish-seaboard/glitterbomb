export function EmptyState() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        color: 'var(--text-tertiary)',
        gap: 12,
        padding: 40,
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 48, opacity: 0.4 }}>🔗</div>
      <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-tertiary)' }}>Select a link from the tree</div>
      <div style={{ fontSize: 13 }}>Click on any link to view and edit its details</div>
    </div>
  );
}
