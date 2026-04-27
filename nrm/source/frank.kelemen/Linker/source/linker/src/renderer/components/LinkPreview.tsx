import { useState, useRef } from 'react';

interface LinkPreviewProps {
  href: string;
  children: React.ReactNode;
}

export function LinkPreview({ href, children }: LinkPreviewProps) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = (e: React.MouseEvent) => {
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    setPos({ x: rect.left, y: rect.bottom + 4 });
    timer.current = setTimeout(() => setShow(true), 400);
  };

  const handleMouseLeave = () => {
    if (timer.current) clearTimeout(timer.current);
    setShow(false);
  };

  // Determine friendly label for the URL
  let label = href;
  try {
    if (href.startsWith('http')) {
      const u = new URL(href);
      label = u.hostname + (u.pathname !== '/' ? u.pathname : '');
    } else if (href.startsWith('file:///')) {
      label = decodeURIComponent(href.replace('file:///', ''));
    }
  } catch { /* keep raw */ }

  return (
    <span
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ position: 'relative' }}
    >
      {children}
      {show && (
        <div
          style={{
            position: 'fixed',
            left: Math.min(pos.x, window.innerWidth - 320),
            top: pos.y,
            zIndex: 50,
            background: 'var(--surface)',
            border: '1px solid var(--stroke)',
            borderRadius: 8,
            boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
            padding: '8px 12px',
            maxWidth: 300,
            fontSize: 11,
            color: 'var(--text-secondary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          <div style={{ fontWeight: 600, color: 'var(--primary)', marginBottom: 2 }}>
            🔗 Link Preview
          </div>
          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</div>
        </div>
      )}
    </span>
  );
}
