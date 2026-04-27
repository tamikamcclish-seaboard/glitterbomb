interface RadioOption {
  label: string;
  description?: string;
  value: string;
}

interface RadioGroupProps {
  label: string;
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
}

export function RadioGroup({ label, options, value, onChange }: RadioGroupProps) {
  return (
    <fieldset style={{ border: 'none', marginBottom: 14 }}>
      <legend style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
        {label}
      </legend>
      {options.map((opt) => (
        <label
          key={opt.value}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            padding: '6px 0',
            cursor: 'pointer',
          }}
        >
          <input
            type="radio"
            name={label}
            value={opt.value}
            checked={value === opt.value}
            onChange={() => onChange(opt.value)}
            style={{ marginTop: 3, accentColor: 'var(--primary)' }}
          />
          <div>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{opt.label}</div>
            {opt.description && (
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{opt.description}</div>
            )}
          </div>
        </label>
      ))}
    </fieldset>
  );
}
