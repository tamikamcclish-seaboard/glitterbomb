import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function PrimaryButton({ children, style, ...props }: PrimaryButtonProps) {
  return (
    <button
      {...props}
      style={{
        fontFamily: "'Lato', sans-serif",
        fontSize: 13,
        fontWeight: 700,
        border: 'none',
        borderRadius: 6,
        padding: '8px 18px',
        cursor: props.disabled ? 'not-allowed' : 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        background: 'var(--primary)',
        color: '#fff',
        boxShadow: 'var(--shadow-sm)',
        transition: 'all 0.2s var(--ease)',
        opacity: props.disabled ? 0.5 : 1,
        ...style,
      }}
    >
      {children}
    </button>
  );
}
