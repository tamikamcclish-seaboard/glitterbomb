import type { InputHTMLAttributes } from 'react';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function TextField({ label, value, onChange, style, ...props }: TextFieldProps) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label
        style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}
      >
        {label}
      </label>
      <input
        {...props}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: '100%',
          padding: '8px 12px',
          border: '1.5px solid var(--stroke)',
          borderRadius: 6,
          fontFamily: "'Lato', sans-serif",
          fontSize: 14,
          color: 'var(--body)',
          background: 'var(--surface)',
          transition: 'border-color 0.2s var(--ease), box-shadow 0.2s var(--ease)',
          outline: 'none',
          ...style,
        }}
        onFocus={(e) => {
          e.target.style.borderColor = 'var(--primary)';
          e.target.style.boxShadow = '0 0 0 3px rgba(2,81,155,0.1)';
        }}
        onBlur={(e) => {
          e.target.style.borderColor = 'var(--stroke)';
          e.target.style.boxShadow = 'none';
          props.onBlur?.(e as never);
        }}
      />
    </div>
  );
}
