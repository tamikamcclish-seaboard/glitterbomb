import { useState } from 'react';
import { useTreeStore } from '../store/tree-store';
import type { AttributeDefinition, ConnectorType } from '../../shared/types';
import { PrimaryButton } from './ui/PrimaryButton';
import { SecondaryButton } from './ui/SecondaryButton';

const ATTR_TYPES: AttributeDefinition['type'][] = ['text', 'number', 'date', 'boolean', 'select'];

export function ConnectorTypeEditor() {
  const connectorTypes = useTreeStore((s) => s.connectorTypes);
  const addConnectorType = useTreeStore((s) => s.addConnectorType);
  const updateConnectorType = useTreeStore((s) => s.updateConnectorType);
  const removeConnectorType = useTreeStore((s) => s.removeConnectorType);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = connectorTypes.find((ct) => ct.id === selectedId) ?? null;

  const handleAdd = () => {
    const ct: ConnectorType = { id: crypto.randomUUID(), name: 'New Connector', attributes: [] };
    addConnectorType(ct);
    setSelectedId(ct.id);
  };

  const handleRename = (name: string) => {
    if (!selectedId) return;
    updateConnectorType(selectedId, { name });
  };

  const handleDelete = () => {
    if (!selectedId) return;
    removeConnectorType(selectedId);
    setSelectedId(null);
  };

  const saveAttrs = (attrs: AttributeDefinition[]) => {
    if (!selectedId) return;
    updateConnectorType(selectedId, { attributes: attrs });
  };

  const addAttr = () => {
    if (!selected) return;
    saveAttrs([...selected.attributes, { id: crypto.randomUUID(), name: '', type: 'text' }]);
  };

  const updateAttr = (id: string, updates: Partial<AttributeDefinition>) => {
    if (!selected) return;
    saveAttrs(selected.attributes.map((a) => (a.id === id ? { ...a, ...updates } : a)));
  };

  const removeAttr = (id: string) => {
    if (!selected) return;
    saveAttrs(selected.attributes.filter((a) => a.id !== id));
  };

  return (
    <div style={{ padding: 24, maxWidth: 800, height: '100%', overflow: 'auto' }}>
      <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--heading)', marginBottom: 16 }}>
        🔗 Connector Types
      </h2>
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
        Define types of connectors (relationships) with custom attributes. Each connector type
        describes the data carried by a specific kind of connection between items.
      </p>

      <div style={{ display: 'flex', gap: 20 }}>
        {/* Left column: connector types list */}
        <div style={{ width: 220, flexShrink: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
            Types
          </div>
          {connectorTypes.length === 0 && (
            <div style={{ fontSize: 13, color: 'var(--text-faint)', fontStyle: 'italic', padding: '8px 0' }}>
              No connector types defined yet.
            </div>
          )}
          {connectorTypes.map((ct) => (
            <div
              key={ct.id}
              onClick={() => setSelectedId(ct.id)}
              style={{
                padding: '8px 12px',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: selectedId === ct.id ? 700 : 400,
                background: selectedId === ct.id ? 'rgba(2,81,155,0.08)' : 'transparent',
                color: selectedId === ct.id ? 'var(--primary)' : 'var(--body)',
                border: selectedId === ct.id ? '1.5px solid var(--primary)' : '1.5px solid transparent',
                marginBottom: 4,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span style={{ fontSize: 14 }}>🔗</span>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {ct.name}
              </span>
              <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>
                {ct.attributes.length}
              </span>
            </div>
          ))}
          <SecondaryButton onClick={handleAdd} style={{ fontSize: 12, padding: '6px 14px', marginTop: 8, width: '100%', justifyContent: 'center' }}>
            + New Type
          </SecondaryButton>
        </div>

        {/* Right column: attribute editor */}
        <div style={{ flex: 1 }}>
          {!selected ? (
            <div style={{ fontSize: 13, color: 'var(--text-faint)', fontStyle: 'italic', paddingTop: 40, textAlign: 'center' }}>
              Select a connector type to edit, or create a new one.
            </div>
          ) : (
            <>
              {/* Name + delete row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <input
                  value={selected.name}
                  onChange={(e) => handleRename(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    border: '1.5px solid var(--stroke)',
                    borderRadius: 6,
                    fontSize: 14,
                    fontWeight: 600,
                    fontFamily: "'Lato', sans-serif",
                    background: 'var(--surface)',
                    color: 'var(--body)',
                    outline: 'none',
                  }}
                />
                <button
                  onClick={handleDelete}
                  title="Delete this connector type"
                  style={{
                    background: 'none',
                    border: '1.5px solid var(--error)',
                    borderRadius: 6,
                    color: 'var(--error)',
                    cursor: 'pointer',
                    padding: '6px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    fontFamily: "'Lato', sans-serif",
                  }}
                >
                  🗑️ Delete
                </button>
              </div>

              {/* Attributes heading */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 110px 100px 50px 36px',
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

              {selected.attributes.length === 0 && (
                <div style={{ fontSize: 13, color: 'var(--text-faint)', fontStyle: 'italic', padding: '12px 0' }}>
                  No attributes. Click &quot;+ Add Attribute&quot; below.
                </div>
              )}

              {selected.attributes.map((attr) => (
                <div
                  key={attr.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 110px 100px 50px 36px',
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

              <SecondaryButton onClick={addAttr} style={{ fontSize: 12, padding: '6px 14px', marginTop: 8 }}>
                + Add Attribute
              </SecondaryButton>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
