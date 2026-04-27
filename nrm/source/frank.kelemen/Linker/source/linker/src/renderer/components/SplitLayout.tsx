import { useRef, useState, useCallback, type ReactNode } from 'react';

interface SplitLayoutProps {
  left: ReactNode;
  right: ReactNode;
  initialWidth?: number;
  minWidth?: number;
  maxWidth?: number;
}

export function SplitLayout({
  left,
  right,
  initialWidth = 300,
  minWidth = 240,
  maxWidth = 9999,
}: SplitLayoutProps) {
  const [width, setWidth] = useState(initialWidth);
  const dragging = useRef(false);

  const onMouseDown = useCallback(() => {
    dragging.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMouseMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      const newWidth = Math.min(maxWidth, Math.max(minWidth, e.clientX));
      setWidth(newWidth);
    };

    const onMouseUp = () => {
      dragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [minWidth, maxWidth]);

  return (
    <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
      <div
        style={{
          width,
          minWidth,
          background: 'var(--surface)',
          borderRight: '1px solid var(--stroke)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '2px 0 8px rgba(0,0,0,0.03)',
          flexShrink: 0,
          overflow: 'auto',
        }}
      >
        {left}
      </div>
      <div
        onMouseDown={onMouseDown}
        style={{
          width: 4,
          cursor: 'col-resize',
          background: 'transparent',
          flexShrink: 0,
          zIndex: 10,
        }}
        role="separator"
        aria-orientation="vertical"
      />
      <div
        style={{
          flex: 1,
          overflow: 'auto',
          background: 'var(--page-bg)',
        }}
      >
        {right}
      </div>
    </div>
  );
}
