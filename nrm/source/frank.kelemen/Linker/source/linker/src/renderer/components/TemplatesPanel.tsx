import { useTreeStore } from '../store/tree-store';
import { collectAllNodes } from '../store/tree-utils';
import { SecondaryButton } from './ui/SecondaryButton';

export function TemplatesPanel() {
  const tree = useTreeStore((s) => s.tree);
  const addLink = useTreeStore((s) => s.addLink);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);

  const templates = collectAllNodes(tree).filter((n) => n.template && n.type === 'wiki');

  const handleUseTemplate = (tmpl: typeof templates[0]) => {
    const now = new Date().toISOString();
    const newPage = {
      id: crypto.randomUUID(),
      type: 'wiki' as const,
      name: `${tmpl.name} (new)`,
      content: tmpl.content ?? '',
      tags: tmpl.tags,
      createdAt: now,
      updatedAt: now,
    };
    addLink(null, newPage);
    setSelectedId(newPage.id);
  };

  if (templates.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
        <div>No templates yet</div>
        <div style={{ fontSize: 11, marginTop: 6 }}>
          Edit a wiki page and toggle "Save as Template" to create one
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '8px 0' }}>
      <div
        style={{
          padding: '2px 14px 8px',
          fontSize: 10,
          fontWeight: 700,
          color: 'var(--text-faint)',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        }}
      >
        {templates.length} template{templates.length !== 1 ? 's' : ''}
      </div>
      {templates.map((tmpl) => (
        <div
          key={tmpl.id}
          style={{
            padding: '8px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            borderBottom: '1px solid var(--stroke)',
          }}
        >
          <span style={{ fontSize: 16 }}>📋</span>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {tmpl.name}
            </div>
            {tmpl.tags && (
              <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 1 }}>{tmpl.tags}</div>
            )}
          </div>
          <SecondaryButton
            onClick={() => handleUseTemplate(tmpl)}
            style={{ padding: '3px 10px', fontSize: 10, flexShrink: 0 }}
          >
            Use
          </SecondaryButton>
        </div>
      ))}
    </div>
  );
}
