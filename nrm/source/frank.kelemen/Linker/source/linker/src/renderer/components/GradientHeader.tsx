interface GradientHeaderProps {
  onImport: () => void;
  onExport: () => void;
  darkMode?: boolean;
  onToggleDark?: () => void;
}

export function GradientHeader({ onImport, onExport, darkMode, onToggleDark }: GradientHeaderProps) {
  const headerBtnStyle: React.CSSProperties = {
    fontFamily: "'Lato', sans-serif",
    fontSize: 12,
    fontWeight: 700,
    border: 'none',
    borderRadius: 6,
    padding: '6px 14px',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    background: 'rgba(255,255,255,0.15)',
    color: '#fff',
    backdropFilter: 'blur(4px)',
    transition: 'all 0.2s var(--ease)',
  };
  return (
    <header
      style={{
        background: 'linear-gradient(135deg, var(--primary-dark), var(--primary))',
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        height: 56,
        flexShrink: 0,
        boxShadow: 'var(--shadow-md)',
        zIndex: 100,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 20, fontWeight: 900, letterSpacing: -0.5 }}>
        <span style={{ fontSize: 24 }}>🔗</span>
        Linker
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={onToggleDark} style={headerBtnStyle} title={darkMode ? 'Light mode (Ctrl+D)' : 'Dark mode (Ctrl+D)'}>
          {darkMode ? '☀️' : '🌙'}
        </button>
        <button onClick={onImport} style={headerBtnStyle}>
          📥 Import
        </button>
        <button onClick={onExport} style={headerBtnStyle}>
          📤 Export
        </button>
      </div>
    </header>
  );
}
