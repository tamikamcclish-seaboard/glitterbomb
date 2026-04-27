import { useTreeStore } from '../store/tree-store';
import type { AttributeDefinition } from '../../shared/types';
import { SecondaryButton } from './ui/SecondaryButton';

const ATTR_TYPES: AttributeDefinition['type'][] = ['text', 'number', 'date', 'boolean', 'select'];

export function AppAttributeEditor() {
  const applicationAttributes = useTreeStore((s) => s.applicationAttributes);
  const addApplicationAttribute = useTreeStore((s) => s.addApplicationAttribute);
  const updateApplicationAttribute = useTreeStore((s) => s.updateApplicationAttribute);
  const removeApplicationAttribute = useTreeStore((s) => s.removeApplicationAttribute);

  const addAttr = () => {
    addApplicationAttribute({ id: crypto.randomUUID(), name: '', type: 'text' });
  };

  return (
    <div style={{ padding: 24, maxWidth: 700, height: '100%', overflow: 'auto' }}>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--heading)', marginBottom: 16 }}>
        App Attributes
      </h2>
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
        Define the attributes shared by <strong>all</strong> applications and sub-applications.
        Every application node will have these same fields available for data entry.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 110px 120px 50px 36px',
          gap: 8,
          fontSize: 11,
          fontWeight: 700,
          color: 'var(--text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          marginBottom: 8,
          paddingBottom: 6,
          borderBottom: '1px solid var(--divider)',
        }}
      >
        <span>Name</span>
        <span>Type</span>
        <span>Options</span>
        <span>Req</span>
        <span />
      </div>

      {applicationAttributes.length === 0 && (
        <div style={{ fontSize: 13, color: 'var(--text-faint)', fontStyle: 'italic', padding: '12px 0' }}>
          No application attributes defined yet. Click "+ Add Attribute" below.
        </div>
      )}

      {applicationAttributes.map((attr) => (
        <div
          key={attr.id}
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 110px 120px 50px 36px',
            gap: 8,
            alignItems: 'center',
            marginBottom: 6,
          }}
        >
          <input
            value={attr.name}
            onChange={(e) => updateApplicationAttribute(attr.id, { name: e.target.value })}
            placeholder="Attribute name"
            style={{
              padding: '6px 10px',
              border: '1.5px solid var(--stroke)',
              borderRadius: 5,
              fontSize: 13,
              fontFamily: "'Lato', sans-serif",
              background: 'var(--surface)',
              color: 'var(--body)',
              outline: 'none',
            }}
          />
          <select
            value={attr.type}
            onChange={(e) => updateApplicationAttribute(attr.id, { type: e.target.value as AttributeDefinition['type'] })}
            style={{
              padding: '6px 8px',
              border: '1.5px solid var(--stroke)',
              borderRadius: 5,
              fontSize: 12,
              fontFamily: "'Lato', sans-serif",
              background: 'var(--surface)',
              color: 'var(--body)',
              outline: 'none',
            }}
          >
            {ATTR_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input
            value={(attr.options ?? []).join(', ')}
            onChange={(e) => updateApplicationAttribute(attr.id, { options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
            placeholder={attr.type === 'select' ? 'a, b, c' : '\u2014'}
            disabled={attr.type !== 'select'}
            style={{
              padding: '6px 8px',
              border: '1.5px solid var(--stroke)',
              borderRadius: 5,
              fontSize: 12,
              fontFamily: "'Lato', sans-serif",
              background: attr.type === 'select' ? 'var(--surface)' : 'var(--surface-sunken)',
              color: attr.type === 'select' ? 'var(--body)' : 'var(--text-faint)',
              outline: 'none',
            }}
          />
          <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={attr.required ?? false}
              onChange={(e) => updateApplicationAttribute(attr.id, { required: e.target.checked })}
            />
          </label>
          <button
            onClick={() => removeApplicationAttribute(attr.id)}
            title="Remove attribute"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: 16,
              color: 'var(--error)',
              padding: 0,
            }}
          >
            \u2715
          </button>
        </div>
      ))}

      <SecondaryButton onClick={addAttr} style={{ fontSize: 12, padding: '6px 14px', marginTop: 8 }}>
        + Add Attribute
      </SecondaryButton>
    </div>
  );
}
