import { useState, useEffect, useCallback, useRef } from 'react';
import { useSelectedNode } from '../store/selectors';
import { useTreeStore } from '../store/tree-store';
import { EmptyState } from './EmptyState';
import { TextField } from './ui/TextField';
import { TextArea } from './ui/TextArea';
import { PrimaryButton } from './ui/PrimaryButton';
import { WikiPage } from './WikiPage';
import { DiagramView } from './DiagramView';
import { AttributesPanel } from './AttributesPanel';
import { useToast } from './ui/Toast';

export function DetailPanel() {
  const selectedNode = useSelectedNode();
  const updateNode = useTreeStore((s) => s.updateNode);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);
  const nodeTypeSchemas = useTreeStore((s) => s.nodeTypeSchemas);
  const setNodeAttribute = useTreeStore((s) => s.setNodeAttribute);
  const { show: showToast } = useToast();

  const [name, setName] = useState('');
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [content, setContent] = useState('');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'idle'>('idle');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (selectedNode) {
      setName(selectedNode.name);
      setTags(selectedNode.tags ?? '');
      setNotes(selectedNode.notes ?? '');
      setContent(selectedNode.content ?? '');
      setSaveStatus('idle');
    }
  }, [selectedNode?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const debouncedSave = useCallback(
    (field: string, value: string) => {
      if (!selectedNode) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      setSaveStatus('saving');
      saveTimer.current = setTimeout(() => {
        updateNode(selectedNode.id, { [field]: value });
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
      }, 500);
    },
    [selectedNode, updateNode],
  );

  if (!selectedNode) return <EmptyState />;

  if (selectedNode.type === 'wiki') {
    return <WikiPage node={selectedNode} onClose={() => setSelectedId(null)} />;
  }

  if (selectedNode.type === 'diagram') {
    return <DiagramView node={selectedNode} onClose={() => setSelectedId(null)} />;
  }

  const isContainer = selectedNode.type === 'group' || selectedNode.type === 'application' || selectedNode.type === 'sub_application';
  const typeLabel = selectedNode.type === 'application' ? '🏢 APPLICATION'
    : selectedNode.type === 'sub_application' ? '📦 SUB-APPLICATION'
    : selectedNode.type === 'group' ? '📁 FOLDER'
    : selectedNode.linkType === 'web' ? '🌐 WEB LINK'
    : selectedNode.linkType === 'onedrive' ? '☁️ ONEDRIVE'
    : '🔗 LOCAL FILE';
  const typeColor = selectedNode.type === 'application' || selectedNode.type === 'sub_application' ? 'var(--primary)'
    : selectedNode.type === 'group' ? 'var(--text-secondary)'
    : selectedNode.linkType === 'web' ? 'var(--info)'
    : selectedNode.linkType === 'onedrive' ? 'var(--success)'
    : 'var(--warning)';

  const schema = nodeTypeSchemas.find((s) => s.nodeType === selectedNode.type);
  const attrDefs = schema?.attributes ?? [];

  const tagPills = tags.split(',').map((t) => t.trim()).filter(Boolean);

  return (
    <div style={{ padding: 28, maxWidth: 600 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: 1,
            color: typeColor,
          }}
        >
          {typeLabel}
        </span>
        <button
          onClick={() => setSelectedId(null)}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--text-tertiary)',
            fontSize: 20,
          }}
          aria-label="Close detail panel"
        >
          ✕
        </button>
      </div>

      <TextField
        label="Name"
        value={name}
        onChange={(v) => {
          setName(v);
          debouncedSave('name', v);
        }}
      />

      {!isContainer ? (
        <>
          <div style={{ marginBottom: 14 }}>
            <label
              style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}
            >
              URL
            </label>
            <div
              style={{
                padding: '8px 12px',
                border: '1.5px solid var(--stroke)',
                borderRadius: 6,
                background: 'var(--card-bg)',
                fontSize: 13,
                wordBreak: 'break-all',
              }}
            >
              {selectedNode.url ? (
                <a
                  href={selectedNode.url}
                  onClick={(e) => {
                    e.preventDefault();
                    window.linkerAPI.openLink(selectedNode.url!);
                  }}
                  style={{ color: 'var(--primary)', textDecoration: 'none' }}
                >
                  {selectedNode.url}
                </a>
              ) : (
                <span style={{ color: 'var(--text-tertiary)' }}>No URL</span>
              )}
            </div>
          </div>
        </>
      ) : null}

      <TextField
        label="Tags"
        value={tags}
        placeholder="comma-separated tags"
        onChange={(v) => {
          setTags(v);
          debouncedSave('tags', v);
        }}
      />

      {tagPills.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 14, marginTop: -8 }}>
          {tagPills.map((tag, i) => (
            <span
              key={i}
              style={{
                fontSize: 11,
                padding: '2px 8px',
                borderRadius: 10,
                background: 'rgba(2,81,155,0.08)',
                color: 'var(--primary)',
                fontWeight: 600,
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <TextArea
        label="Notes"
        value={notes}
        placeholder="Add notes..."
        onChange={(v) => {
          setNotes(v);
          debouncedSave('notes', v);
        }}
      />

      {attrDefs.length > 0 && (
        <AttributesPanel
          definitions={attrDefs}
          values={selectedNode.attributes ?? {}}
          onChange={(attrId, value) => setNodeAttribute(selectedNode.id, attrId, value)}
        />
      )}

      {saveStatus !== 'idle' && (
        <div style={{ fontSize: 12, color: 'var(--success)', fontWeight: 600, marginBottom: 14 }}>
          {saveStatus === 'saving' ? '💾 Saving...' : '✔ Auto-saved'}
        </div>
      )}

      {!isContainer && selectedNode.type === 'link' && (
        <PrimaryButton
          onClick={() => {
            if (selectedNode.url) {
              window.linkerAPI.openLink(selectedNode.url);
            } else {
              showToast('No URL to open', 'info');
            }
          }}
          style={{ width: '100%', justifyContent: 'center', padding: '10px 18px', marginTop: 8 }}
        >
          🔗 Go to Link
        </PrimaryButton>
      )}
    </div>
  );
}
