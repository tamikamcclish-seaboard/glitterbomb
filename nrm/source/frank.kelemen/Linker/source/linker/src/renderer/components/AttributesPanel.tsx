import { useTreeStore } from '../store/tree-store';
import type { AttributeDefinition } from '../../shared/types';

interface AttributesPanelProps {
  /** The attribute definitions that apply to this object */
  definitions: AttributeDefinition[];
  /** Current attribute values keyed by definition id */
  values: Record<string, string | number | boolean>;
  /** Called when a value changes */
  onChange: (attrId: string, value: string | number | boolean) => void;
}

export function AttributesPanel({ definitions, values, onChange }: AttributesPanelProps) {
  if (definitions.length === 0) return null;

  return (
    <div style={{ marginBottom: 14 }}>
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: 'var(--text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          marginBottom: 10,
          paddingBottom: 6,
          borderBottom: '1px solid var(--divider)',
        }}
      >
        Custom Attributes
      </div>
      {definitions.map((def) => {
        const val = values[def.id];
        return (
          <div key={def.id} style={{ marginBottom: 12 }}>
            <label
              style={{
                display: 'block',
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: 4,
              }}
            >
              {def.name || '(unnamed)'}
              {def.required && <span style={{ color: 'var(--error)', marginLeft: 3 }}>*</span>}
            </label>
            {def.type === 'text' && (
              <input
                value={(val as string) ?? ''}
                onChange={(e) => onChange(def.id, e.target.value)}
                style={inputStyle}
              />
            )}
            {def.type === 'number' && (
              <input
                type="number"
                value={val !== undefined ? String(val) : ''}
                onChange={(e) => onChange(def.id, e.target.value === '' ? '' : Number(e.target.value))}
                style={inputStyle}
              />
            )}
            {def.type === 'date' && (
              <input
                type="date"
                value={(val as string) ?? ''}
                onChange={(e) => onChange(def.id, e.target.value)}
                style={inputStyle}
              />
            )}
            {def.type === 'boolean' && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={!!val}
                  onChange={(e) => onChange(def.id, e.target.checked)}
                />
                <span style={{ fontSize: 13, color: 'var(--body)' }}>{val ? 'Yes' : 'No'}</span>
              </label>
            )}
            {def.type === 'select' && (
              <select
                value={(val as string) ?? ''}
                onChange={(e) => onChange(def.id, e.target.value)}
                style={inputStyle}
              >
                <option value="">— select —</option>
                {(def.options ?? []).map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            )}
          </div>
        );
      })}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '7px 10px',
  border: '1.5px solid var(--stroke)',
  borderRadius: 5,
  fontSize: 13,
  fontFamily: "'Lato', sans-serif",
  background: 'var(--surface)',
  color: 'var(--body)',
  outline: 'none',
  boxSizing: 'border-box',
};
