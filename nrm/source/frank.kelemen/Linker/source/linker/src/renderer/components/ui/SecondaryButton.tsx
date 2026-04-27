import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface SecondaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function SecondaryButton({ children, style, ...props }: SecondaryButtonProps) {
  return (
    <button
      {...props}
      style={{
        fontFamily: "'Lato', sans-serif",
        fontSize: 13,
        fontWeight: 700,
        borderRadius: 6,
        padding: '8px 18px',
        cursor: props.disabled ? 'not-allowed' : 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        background: 'transparent',
        color: 'var(--primary)',
        border: '1.5px solid var(--primary)',
        transition: 'all 0.2s var(--ease)',
        opacity: props.disabled ? 0.5 : 1,
        ...style,
      }}
    >
      {children}
    </button>
  );
}
