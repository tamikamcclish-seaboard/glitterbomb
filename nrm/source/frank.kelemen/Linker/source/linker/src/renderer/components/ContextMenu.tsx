import { useEffect, useRef } from 'react';

export interface ContextMenuAction {
  label: string;
  icon: string;
  onClick: () => void;
  danger?: boolean;
}

interface ContextMenuProps {
  x: number;
  y: number;
  actions: ContextMenuAction[];
  onClose: () => void;
}

export function ContextMenu({ x, y, actions, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', keyHandler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', keyHandler);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      role="menu"
      style={{
        position: 'fixed',
        left: x,
        top: y,
        background: 'var(--surface)',
        borderRadius: 8,
        boxShadow: 'var(--shadow-lg)',
        border: '1px solid var(--stroke)',
        padding: '4px 0',
        minWidth: 180,
        zIndex: 1000,
        animation: 'menuIn 0.15s var(--spring)',
      }}
    >
      <style>{`@keyframes menuIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }`}</style>
      {actions.map((action, i) => (
        <button
          key={i}
          role="menuitem"
          onClick={() => {
            action.onClick();
            onClose();
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            width: '100%',
            padding: '8px 16px',
            border: 'none',
            background: 'none',
            fontFamily: "'Lato', sans-serif",
            fontSize: 13,
            color: action.danger ? 'var(--error)' : 'var(--body)',
            cursor: 'pointer',
            textAlign: 'left',
            transition: 'background 0.1s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = action.danger
              ? 'rgba(244,67,54,0.06)'
              : 'rgba(0,0,0,0.04)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'none';
          }}
        >
          <span>{action.icon}</span>
          {action.label}
        </button>
      ))}
    </div>
  );
}
