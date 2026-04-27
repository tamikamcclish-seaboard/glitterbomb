import { useState } from 'react';
import { useTreeStore } from '../store/tree-store';
import type { AttributeDefinition, NodeTypeSchema } from '../../shared/types';
import { PrimaryButton } from './ui/PrimaryButton';
import { SecondaryButton } from './ui/SecondaryButton';

const NODE_TYPES = [
  { value: 'group', label: '📁 Folder' },
  { value: 'link', label: '🔗 Link' },
  { value: 'wiki', label: '📝 Wiki Page' },
  { value: 'diagram', label: '🧠 Brain Map' },
  { value: 'application', label: '🏢 Application' },
  { value: 'sub_application', label: '📦 Sub-Application' },
] as const;

const ATTR_TYPES: AttributeDefinition['type'][] = ['text', 'number', 'date', 'boolean', 'select'];

export function SchemaEditor() {
  const schemas = useTreeStore((s) => s.nodeTypeSchemas);
  const upsertSchema = useTreeStore((s) => s.upsertNodeTypeSchema);
  const [selectedType, setSelectedType] = useState<string>(NODE_TYPES[0].value);

  const schema = schemas.find((s) => s.nodeType === selectedType);
  const attributes = schema?.attributes ?? [];

  const save = (attrs: AttributeDefinition[]) => {
    upsertSchema({ nodeType: selectedType, attributes: attrs });
  };

  const addAttr = () => {
    save([...attributes, { id: crypto.randomUUID(), name: '', type: 'text' }]);
  };

  const updateAttr = (id: string, updates: Partial<AttributeDefinition>) => {
    save(attributes.map((a) => (a.id === id ? { ...a, ...updates } : a)));
  };

  const removeAttr = (id: string) => {
    save(attributes.filter((a) => a.id !== id));
  };

  return (
    <div style={{ padding: 24, maxWidth: 700, height: '100%', overflow: 'auto' }}>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--heading)', marginBottom: 16 }}>
        ⚙️ Attribute Schemas
      </h2>
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
        Define custom attributes for each type of item in your hierarchy.
      </p>

      {/* Node type selector */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
        {NODE_TYPES.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setSelectedType(value)}
            style={{
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: selectedType === value ? 700 : 400,
              border: selectedType === value ? '2px solid var(--primary)' : '1.5px solid var(--stroke)',
              borderRadius: 6,
              background: selectedType === value ? 'rgba(2,81,155,0.08)' : 'var(--surface)',
              color: selectedType === value ? 'var(--primary)' : 'var(--body)',
              cursor: 'pointer',
              fontFamily: "'Lato', sans-serif",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Attributes table */}
      <div style={{ marginBottom: 16 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 120px 100px 60px 40px',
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
        {attributes.length === 0 && (
          <div style={{ fontSize: 13, color: 'var(--text-faint)', fontStyle: 'italic', padding: '12px 0' }}>
            No attributes defined for this type yet.
          </div>
        )}
        {attributes.map((attr) => (
          <div
            key={attr.id}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 120px 100px 60px 40px',
              gap: 8,
              alignItems: 'center',
              marginBottom: 6,
            }}
          >
            <input
              value={attr.name}
              onChange={(e) => updateAttr(attr.id, { name: e.target.value })}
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
              onChange={(e) => updateAttr(attr.id, { type: e.target.value as AttributeDefinition['type'] })}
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
              onChange={(e) => updateAttr(attr.id, { options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
              placeholder={attr.type === 'select' ? 'a, b, c' : '—'}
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
                onChange={(e) => updateAttr(attr.id, { required: e.target.checked })}
              />
            </label>
            <button
              onClick={() => removeAttr(attr.id)}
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
              ✕
            </button>
          </div>
        ))}
      </div>

      <SecondaryButton onClick={addAttr} style={{ fontSize: 12, padding: '6px 14px' }}>
        + Add Attribute
      </SecondaryButton>
    </div>
  );
}
