import { useState, useEffect, useCallback, useRef } from 'react';
import { useTreeStore } from '../store/tree-store';
import { findBacklinks, collectAllNodes, findNodeByName } from '../store/tree-utils';
import { SecondaryButton } from './ui/SecondaryButton';
import { PrimaryButton } from './ui/PrimaryButton';
import { sanitizeHtml } from './sanitize-html';
import { InsertLinkDialog } from './InsertLinkDialog';
import type { TreeNode } from '../../shared/types';

interface WikiPageProps {
  node: TreeNode;
  onClose: () => void;
}

// --- Selection save/restore utilities ---
let savedRange: Range | null = null;

export function saveSelection() {
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0) {
    savedRange = sel.getRangeAt(0).cloneRange();
  }
}

export function restoreSelection() {
  if (savedRange) {
    const sel = window.getSelection();
    if (sel) {
      sel.removeAllRanges();
      sel.addRange(savedRange);
    }
  }
}

export function execWithSelection(cmd: string, value?: string) {
  restoreSelection();
  document.execCommand(cmd, false, value);
}

// --- Toolbar components ---

const toolbarBtnStyle: React.CSSProperties = {
  background: 'none',
  border: '1px solid transparent',
  borderRadius: 4,
  cursor: 'pointer',
  padding: '3px 7px',
  fontSize: 13,
  color: 'var(--text-secondary)',
  fontFamily: 'inherit',
  lineHeight: 1,
};

function ToolbarButton({ cmd, arg, label, title }: { cmd: string; arg?: string; label: string; title: string }) {
  return (
    <button
      title={title}
      style={toolbarBtnStyle}
      onMouseDown={(e) => {
        e.preventDefault();
        execWithSelection(cmd, arg);
      }}
      onMouseEnter={(e) => { (e.currentTarget.style.background = 'var(--toolbar-hover)'); }}
      onMouseLeave={(e) => { (e.currentTarget.style.background = 'none'); }}
    >
      {label}
    </button>
  );
}

function BlockSelect() {
  return (
    <select
      title="Block format"
      style={{
        border: '1px solid var(--stroke)',
        borderRadius: 4,
        fontSize: 11,
        padding: '2px 4px',
        cursor: 'pointer',
        color: 'var(--text-secondary)',
        background: 'var(--surface)',
      }}
      defaultValue=""
      onMouseDown={saveSelection}
      onChange={(e) => {
        if (e.target.value) {
          execWithSelection('formatBlock', e.target.value);
        }
        e.target.value = '';
      }}
    >
      <option value="" disabled>Format</option>
      <option value="p">Paragraph</option>
      <option value="h1">Heading 1</option>
      <option value="h2">Heading 2</option>
      <option value="h3">Heading 3</option>
      <option value="blockquote">Quote</option>
    </select>
  );
}

function Sep() {
  return <div style={{ width: 1, height: 18, background: 'var(--stroke)', margin: '0 4px' }} />;
}

// --- Slash command menu ---
const SLASH_COMMANDS = [
  { label: 'Heading 1', icon: 'H1', action: () => document.execCommand('formatBlock', false, 'h1') },
  { label: 'Heading 2', icon: 'H2', action: () => document.execCommand('formatBlock', false, 'h2') },
  { label: 'Heading 3', icon: 'H3', action: () => document.execCommand('formatBlock', false, 'h3') },
  { label: 'Bullet List', icon: '•', action: () => document.execCommand('insertUnorderedList') },
  { label: 'Numbered List', icon: '1.', action: () => document.execCommand('insertOrderedList') },
  { label: 'Blockquote', icon: '❝', action: () => document.execCommand('formatBlock', false, 'blockquote') },
  { label: 'Horizontal Rule', icon: '―', action: () => document.execCommand('insertHorizontalRule') },
  { label: 'Code Block', icon: '<>', action: (editor: HTMLDivElement) => {
    const pre = document.createElement('pre');
    pre.style.cssText = 'background:#f5f5f5;border:1px solid #ddd;border-radius:6px;padding:12px;font-family:monospace;font-size:13px;overflow-x:auto;';
    const code = document.createElement('code');
    code.textContent = '// code here';
    pre.appendChild(code);
    const sel = window.getSelection();
    if (sel && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(pre);
      range.setStartAfter(pre);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      editor.appendChild(pre);
    }
  }},
  { label: 'Checklist', icon: '☑', action: (editor: HTMLDivElement) => {
    const div = document.createElement('div');
    div.className = 'checklist-item';
    div.innerHTML = '<input type="checkbox" style="margin-right:8px;cursor:pointer;"/><span>To-do item</span>';
    const sel = window.getSelection();
    if (sel && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(div);
      range.setStartAfter(div);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      editor.appendChild(div);
    }
  }},
  { label: 'Table 3×3', icon: '⊞', action: (editor: HTMLDivElement) => {
    const table = document.createElement('table');
    table.style.cssText = 'border-collapse:collapse;width:100%;margin:8px 0;';
    for (let r = 0; r < 3; r++) {
      const tr = document.createElement('tr');
      for (let c = 0; c < 3; c++) {
        const cell = r === 0 ? document.createElement('th') : document.createElement('td');
        cell.style.cssText = 'border:1px solid #ddd;padding:6px 10px;text-align:left;';
        cell.textContent = r === 0 ? `Header ${c + 1}` : ' ';
        tr.appendChild(cell);
      }
      table.appendChild(tr);
    }
    const sel = window.getSelection();
    if (sel && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(table);
      range.setStartAfter(table);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      editor.appendChild(table);
    }
  }},
  { label: 'Image', icon: '🖼️', action: async (editor: HTMLDivElement) => {
    const filePath = await window.linkerAPI.pickFile();
    if (!filePath) return;
    const img = document.createElement('img');
    img.src = `file:///${filePath.replace(/\\/g, '/')}`;
    img.style.cssText = 'max-width:100%;border-radius:6px;margin:8px 0;';
    img.alt = filePath.split(/[\\/]/).pop() ?? 'image';
    const sel = window.getSelection();
    if (sel && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(img);
      range.setStartAfter(img);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      editor.appendChild(img);
    }
  }},
];

interface SlashMenuProps {
  query: string;
  position: { x: number; y: number };
  onSelect: (cmd: typeof SLASH_COMMANDS[0]) => void;
  onClose: () => void;
}

function SlashMenu({ query, position, onSelect, onClose }: SlashMenuProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const filtered = SLASH_COMMANDS.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => { setSelectedIdx(0); }, [query]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIdx((i) => Math.min(i + 1, filtered.length - 1)); }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIdx((i) => Math.max(i - 1, 0)); }
      if (e.key === 'Enter' && filtered.length > 0) { e.preventDefault(); onSelect(filtered[selectedIdx]); }
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [selectedIdx, filtered, onSelect, onClose]);

  if (filtered.length === 0) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: position.x,
        top: position.y,
        zIndex: 20,
        background: 'var(--surface)',
        border: '1px solid var(--stroke)',
        borderRadius: 8,
        boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
        padding: '4px 0',
        minWidth: 200,
        maxHeight: 280,
        overflowY: 'auto',
      }}
      onMouseDown={(e) => e.preventDefault()}
    >
      {filtered.map((cmd, i) => (
        <div
          key={cmd.label}
          onMouseDown={(e) => { e.preventDefault(); onSelect(cmd); }}
          onMouseEnter={() => setSelectedIdx(i)}
          style={{
            padding: '6px 12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            background: i === selectedIdx ? 'rgba(2,81,155,0.08)' : 'transparent',
            color: i === selectedIdx ? 'var(--primary)' : 'var(--body)',
            fontWeight: i === selectedIdx ? 600 : 400,
          }}
        >
          <span style={{ fontSize: 13, width: 24, textAlign: 'center', opacity: 0.7 }}>{cmd.icon}</span>
          {cmd.label}
        </div>
      ))}
    </div>
  );
}

// --- Markdown shortcut handler ---
function handleMarkdownShortcuts(e: React.KeyboardEvent<HTMLDivElement>) {
  if (e.key !== ' ' && e.key !== 'Enter') return;

  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return;

  const range = sel.getRangeAt(0);
  const textNode = range.startContainer;
  if (textNode.nodeType !== Node.TEXT_NODE) return;

  const text = textNode.textContent ?? '';
  const offset = range.startOffset;
  const lineText = text.substring(0, offset);

  // Only trigger on space after the shortcut character
  if (e.key === ' ') {
    const mappings: Record<string, string> = {
      '#': 'h1', '##': 'h2', '###': 'h3',
    };
    if (mappings[lineText]) {
      e.preventDefault();
      textNode.textContent = text.substring(offset);
      document.execCommand('formatBlock', false, mappings[lineText]);
      return;
    }
    if (lineText === '-' || lineText === '*') {
      e.preventDefault();
      textNode.textContent = text.substring(offset);
      document.execCommand('insertUnorderedList');
      return;
    }
    if (lineText === '1.') {
      e.preventDefault();
      textNode.textContent = text.substring(offset);
      document.execCommand('insertOrderedList');
      return;
    }
    if (lineText === '>') {
      e.preventDefault();
      textNode.textContent = text.substring(offset);
      document.execCommand('formatBlock', false, 'blockquote');
      return;
    }
    if (lineText === '[]' || lineText === '[ ]') {
      e.preventDefault();
      const el = textNode.parentElement;
      if (el) {
        const div = document.createElement('div');
        div.className = 'checklist-item';
        div.innerHTML = '<input type="checkbox" style="margin-right:8px;cursor:pointer;"/><span>&#8203;</span>';
        el.replaceWith(div);
        const span = div.querySelector('span');
        if (span) {
          const r = document.createRange();
          r.setStart(span, 0);
          r.collapse(true);
          sel.removeAllRanges();
          sel.addRange(r);
        }
      }
      return;
    }
  }
}

function ColorPicker({ cmd, title, icon }: { cmd: string; title: string; icon: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <button
      title={title}
      style={toolbarBtnStyle}
      onMouseDown={(e) => {
        e.preventDefault();
        saveSelection();
        // Open native color picker via click
        inputRef.current?.click();
      }}
      onMouseEnter={(e) => { (e.currentTarget.style.background = 'var(--toolbar-hover)'); }}
      onMouseLeave={(e) => { (e.currentTarget.style.background = 'none'); }}
    >
      {icon}
      <input
        ref={inputRef}
        type="color"
        tabIndex={-1}
        style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: 0, height: 0 }}
        onChange={(e) => { execWithSelection(cmd, e.target.value); }}
      />
    </button>
  );
}

function FontSizeSelect() {
  return (
    <select
      title="Font size"
      style={{
        border: '1px solid var(--stroke)',
        borderRadius: 4,
        fontSize: 11,
        padding: '2px 4px',
        cursor: 'pointer',
        color: 'var(--text-secondary)',
        background: 'var(--surface)',
      }}
      defaultValue=""
      onMouseDown={saveSelection}
      onChange={(e) => {
        if (e.target.value) {
          execWithSelection('fontSize', e.target.value);
        }
        e.target.value = '';
      }}
    >
      <option value="" disabled>Size</option>
      <option value="1">Small</option>
      <option value="3">Normal</option>
      <option value="5">Large</option>
      <option value="7">Huge</option>
    </select>
  );
}

// --- Backlinks Section ---

/** Replace [[Page Name]] with clickable wiki link anchors in HTML */
function renderWikiLinks(html: string): string {
  return html.replace(/\[\[([^\]]+)\]\]/g, (_match, name: string) => {
    const escaped = name.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<a data-wiki-link="${escaped}" style="color:var(--primary);cursor:pointer;text-decoration:underline;text-decoration-style:dotted" title="Go to ${escaped}">📝 ${escaped}</a>`;
  });
}

function BacklinksSection({ name }: { name: string }) {
  const tree = useTreeStore((s) => s.tree);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);
  const trackRecent = useTreeStore((s) => s.trackRecent);
  const backlinks = findBacklinks(tree, name);

  if (backlinks.length === 0) return null;

  return (
    <div
      style={{
        borderTop: '1px solid var(--stroke)',
        padding: '12px 24px',
        flexShrink: 0,
        background: 'var(--surface-raised)',
      }}
    >
      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>
        🔗 {backlinks.length} backlink{backlinks.length !== 1 ? 's' : ''}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {backlinks.map((bl) => (
          <button
            key={bl.id}
            onClick={() => { setSelectedId(bl.id); trackRecent(bl.id); }}
            style={{
              background: 'rgba(2,81,155,0.06)',
              border: '1px solid rgba(2,81,155,0.15)',
              borderRadius: 6,
              padding: '3px 10px',
              fontSize: 11,
              cursor: 'pointer',
              color: 'var(--primary)',
              fontFamily: "'Lato', sans-serif",
              fontWeight: 600,
            }}
          >
            📝 {bl.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function WikiPage({ node, onClose }: WikiPageProps) {
  const updateNode = useTreeStore((s) => s.updateNode);
  const tree = useTreeStore((s) => s.tree);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);
  const trackRecent = useTreeStore((s) => s.trackRecent);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(node.name);
  const [tags, setTags] = useState(node.tags ?? '');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'idle'>('idle');
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<HTMLAnchorElement | null>(null);
  const [linkPopover, setLinkPopover] = useState<{ el: HTMLAnchorElement; x: number; y: number } | null>(null);
  const [slashMenu, setSlashMenu] = useState<{ query: string; position: { x: number; y: number }; range: Range } | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);

  // Track HTML content separately so we don't lose it across re-renders
  const htmlRef = useRef(node.content ?? '');

  // Continuously save selection and detect links under cursor
  useEffect(() => {
    if (!editing) {
      setLinkPopover(null);
      return;
    }
    const handler = () => {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
        saveSelection();
        // Check if cursor is inside an <a> tag
        let node: Node | null = sel.anchorNode;
        let anchor: HTMLAnchorElement | null = null;
        while (node && node !== editorRef.current) {
          if (node.nodeType === Node.ELEMENT_NODE && (node as Element).tagName === 'A') {
            anchor = node as HTMLAnchorElement;
            break;
          }
          node = node.parentNode;
        }
        if (anchor) {
          const rect = anchor.getBoundingClientRect();
          const editorRect = editorRef.current!.getBoundingClientRect();
          setLinkPopover({
            el: anchor,
            x: rect.left - editorRect.left,
            y: rect.bottom - editorRect.top + 4,
          });
        } else {
          setLinkPopover(null);
        }
      }
    };
    document.addEventListener('selectionchange', handler);
    return () => document.removeEventListener('selectionchange', handler);
  }, [editing]);

  useEffect(() => {
    setTitle(node.name);
    setTags(node.tags ?? '');
    htmlRef.current = node.content ?? '';
    if (editorRef.current) {
      editorRef.current.innerHTML = node.content ?? '';
    }
    setEditing(false);
    setSaveStatus('idle');
  }, [node.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useCallback(
    (updates: Partial<TreeNode>) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      setSaveStatus('saving');
      saveTimer.current = setTimeout(() => {
        updateNode(node.id, updates);
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
      }, 400);
    },
    [node.id, updateNode],
  );

  const handleStartEdit = () => {
    setEditing(true);
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.innerHTML = htmlRef.current;
        editorRef.current.focus();
      }
    }, 50);
  };

  const handleDoneEdit = () => {
    if (editorRef.current) {
      htmlRef.current = editorRef.current.innerHTML;
    }
    setEditing(false);
    save({ name: title, content: htmlRef.current, tags });
  };

  const handleEditorInput = () => {
    if (editorRef.current) {
      htmlRef.current = editorRef.current.innerHTML;
      save({ content: htmlRef.current });

      // Detect slash command
      const sel = window.getSelection();
      if (sel && sel.rangeCount) {
        const range = sel.getRangeAt(0);
        const textNode = range.startContainer;
        if (textNode.nodeType === Node.TEXT_NODE) {
          const text = textNode.textContent ?? '';
          const offset = range.startOffset;
          const before = text.substring(0, offset);
          const slashIdx = before.lastIndexOf('/');
          if (slashIdx !== -1 && (slashIdx === 0 || before[slashIdx - 1] === ' ' || before[slashIdx - 1] === '\n')) {
            const query = before.substring(slashIdx + 1);
            const rect = range.getBoundingClientRect();
            const editorRect = editorRef.current.getBoundingClientRect();
            setSlashMenu({
              query,
              position: { x: rect.left - editorRect.left, y: rect.bottom - editorRect.top + 4 },
              range: range.cloneRange(),
            });
            return;
          }
        }
      }
      setSlashMenu(null);
    }
  };

  const handleSlashSelect = useCallback((cmd: typeof SLASH_COMMANDS[0]) => {
    if (!slashMenu || !editorRef.current) return;
    // Remove the /query text
    const range = slashMenu.range;
    const textNode = range.startContainer;
    if (textNode.nodeType === Node.TEXT_NODE) {
      const text = textNode.textContent ?? '';
      const offset = range.startOffset;
      const before = text.substring(0, offset);
      const slashIdx = before.lastIndexOf('/');
      if (slashIdx !== -1) {
        textNode.textContent = text.substring(0, slashIdx) + text.substring(offset);
        const r = document.createRange();
        r.setStart(textNode, slashIdx);
        r.collapse(true);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(r);
      }
    }
    setSlashMenu(null);
    cmd.action(editorRef.current);
    handleEditorInput();
  }, [slashMenu]);

  const handleInsertLink = (e: React.MouseEvent) => {
    e.preventDefault();
    saveSelection();
    setEditingLink(null);
    setLinkDialogOpen(true);
  };

  const handleEditLink = (anchor: HTMLAnchorElement) => {
    setEditingLink(anchor);
    setLinkPopover(null);
    setLinkDialogOpen(true);
  };

  const handleUnlink = (anchor: HTMLAnchorElement) => {
    // Replace the <a> with its text content
    const text = document.createTextNode(anchor.textContent ?? '');
    anchor.parentNode?.replaceChild(text, anchor);
    setLinkPopover(null);
    handleEditorInput();
  };

  const handleLinkInsert = (url: string, displayText: string) => {
    setLinkDialogOpen(false);
    if (editingLink) {
      // Edit existing link
      editingLink.href = url;
      editingLink.textContent = displayText;
      setEditingLink(null);
      handleEditorInput();
      return;
    }
    restoreSelection();
    // Insert an <a> tag with display text at the cursor position
    const a = document.createElement('a');
    a.href = url;
    a.textContent = displayText;
    a.style.color = 'var(--primary)';
    a.style.textDecoration = 'underline';
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(a);
      // Move cursor after the link
      range.setStartAfter(a);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      // Fallback: append to editor
      editorRef.current?.appendChild(a);
    }
    handleEditorInput();
  };

  // Intercept link clicks in view mode to open them externally
  // and show link preview tooltip on hover
  useEffect(() => {
    const container = viewRef.current;
    if (!container || editing) return;
    const clickHandler = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a');
      if (!target) return;
      e.preventDefault();
      // Handle [[wiki link]] clicks
      const wikiName = target.getAttribute('data-wiki-link');
      if (wikiName) {
        const found = findNodeByName(tree, wikiName);
        if (found) { setSelectedId(found.id); trackRecent(found.id); }
        return;
      }
      if (target.hasAttribute('href')) {
        window.linkerAPI.openLink(target.getAttribute('href')!);
      }
    };
    let previewEl: HTMLDivElement | null = null;
    let previewTimer: ReturnType<typeof setTimeout> | null = null;
    const mouseOverHandler = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a');
      if (target && target.hasAttribute('href')) {
        if (previewTimer) clearTimeout(previewTimer);
        previewTimer = setTimeout(() => {
          const rect = target.getBoundingClientRect();
          const href = target.getAttribute('href') ?? '';
          let label = href;
          try {
            if (href.startsWith('http')) {
              const u = new URL(href);
              label = u.hostname + (u.pathname !== '/' ? u.pathname : '');
            } else if (href.startsWith('file:///')) {
              label = decodeURIComponent(href.replace('file:///', ''));
            }
          } catch { /* keep raw */ }
          previewEl = document.createElement('div');
          previewEl.style.cssText = 'position:fixed;z-index:50;background:var(--surface);border:1px solid var(--stroke);border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,0.12);padding:6px 10px;max-width:300px;font-size:11px;color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none;';
          previewEl.style.left = `${Math.min(rect.left, window.innerWidth - 320)}px`;
          previewEl.style.top = `${rect.bottom + 4}px`;
          previewEl.textContent = `🔗 ${label}`;
          document.body.appendChild(previewEl);
        }, 400);
      }
    };
    const mouseOutHandler = () => {
      if (previewTimer) clearTimeout(previewTimer);
      if (previewEl) { previewEl.remove(); previewEl = null; }
    };
    container.addEventListener('click', clickHandler);
    container.addEventListener('mouseover', mouseOverHandler);
    container.addEventListener('mouseout', mouseOutHandler);
    return () => {
      container.removeEventListener('click', clickHandler);
      container.removeEventListener('mouseover', mouseOverHandler);
      container.removeEventListener('mouseout', mouseOutHandler);
      mouseOutHandler();
    };
  }, [editing, tree, setSelectedId, trackRecent]);

  const createdDate = new Date(node.createdAt).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
  });
  const updatedDate = new Date(node.updatedAt).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const tagPills = tags.split(',').map((t) => t.trim()).filter(Boolean);
  const plainText = editorRef.current?.innerText ?? htmlRef.current.replace(/<[^>]*>/g, ' ');
  const wordCount = plainText.trim() ? plainText.trim().split(/\s+/).length : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 20px',
          borderBottom: '1px solid var(--stroke)',
          background: 'var(--surface-raised)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>📝</span>
          {saveStatus !== 'idle' && (
            <span style={{ fontSize: 10, color: 'var(--success)', fontWeight: 600 }}>
              {saveStatus === 'saving' ? '💾 Saving...' : '✔ Saved'}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {editing && (
            <button
              onClick={() => updateNode(node.id, { template: !node.template })}
              title={node.template ? 'Remove template' : 'Save as template'}
              style={{
                background: node.template ? 'rgba(156,39,176,0.1)' : 'none',
                border: '1px solid ' + (node.template ? 'var(--tag-text)' : 'var(--stroke)'),
                borderRadius: 4,
                cursor: 'pointer',
                padding: '3px 8px',
                fontSize: 10,
                color: node.template ? 'var(--tag-text)' : 'var(--text-tertiary)',
                fontFamily: "'Lato', sans-serif",
              }}
            >
              📋 {node.template ? 'Template ✓' : 'Template'}
            </button>
          )}
          {editing ? (
            <PrimaryButton onClick={handleDoneEdit} style={{ padding: '4px 14px', fontSize: 11 }}>
              ✓ Done
            </PrimaryButton>
          ) : (
            <SecondaryButton onClick={handleStartEdit} style={{ padding: '4px 14px', fontSize: 11 }}>
              ✏️ Edit
            </SecondaryButton>
          )}
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-tertiary)',
              fontSize: 16,
              padding: '2px 4px',
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Formatting toolbar (edit mode) */}
      {editing && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            padding: '4px 20px',
            borderBottom: '1px solid var(--stroke)',
            background: 'var(--surface-sunken)',
            flexShrink: 0,
            flexWrap: 'wrap',
          }}
        >
          <BlockSelect />
          <FontSizeSelect />
          <Sep />
          <ToolbarButton cmd="bold" label="B" title="Bold (Ctrl+B)" />
          <ToolbarButton cmd="italic" label="I" title="Italic (Ctrl+I)" />
          <ToolbarButton cmd="underline" label="U̲" title="Underline (Ctrl+U)" />
          <ToolbarButton cmd="strikeThrough" label="S̶" title="Strikethrough" />
          <ToolbarButton cmd="superscript" label="X²" title="Superscript" />
          <ToolbarButton cmd="subscript" label="X₂" title="Subscript" />
          <Sep />
          <ColorPicker cmd="foreColor" title="Text color" icon="🎨" />
          <ColorPicker cmd="hiliteColor" title="Highlight color" icon="🖍️" />
          <Sep />
          <ToolbarButton cmd="justifyLeft" label="⫷" title="Align left" />
          <ToolbarButton cmd="justifyCenter" label="≡" title="Align center" />
          <ToolbarButton cmd="justifyRight" label="⫸" title="Align right" />
          <Sep />
          <ToolbarButton cmd="insertUnorderedList" label="•" title="Bullet list" />
          <ToolbarButton cmd="insertOrderedList" label="1." title="Numbered list" />
          <ToolbarButton cmd="indent" label="→" title="Indent" />
          <ToolbarButton cmd="outdent" label="←" title="Outdent" />
          <Sep />
          <button
            title="Insert link"
            style={toolbarBtnStyle}
            onMouseDown={handleInsertLink}
            onMouseEnter={(e) => { (e.currentTarget.style.background = 'var(--toolbar-hover)'); }}
            onMouseLeave={(e) => { (e.currentTarget.style.background = 'none'); }}
          >
            🔗
          </button>
          <ToolbarButton cmd="insertHorizontalRule" label="―" title="Horizontal rule" />
          <Sep />
          <ToolbarButton cmd="undo" label="↩" title="Undo (Ctrl+Z)" />
          <ToolbarButton cmd="redo" label="↪" title="Redo (Ctrl+Y)" />
          <ToolbarButton cmd="removeFormat" label="✕" title="Clear formatting" />
          <Sep />
          <button
            title="Insert table"
            style={toolbarBtnStyle}
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
              const tableCmd = SLASH_COMMANDS.find((c) => c.label === 'Table 3×3');
              if (tableCmd && editorRef.current) { tableCmd.action(editorRef.current); handleEditorInput(); }
            }}
            onMouseEnter={(e) => { (e.currentTarget.style.background = 'var(--toolbar-hover)'); }}
            onMouseLeave={(e) => { (e.currentTarget.style.background = 'none'); }}
          >
            ⊞
          </button>
          <button
            title="Insert checklist"
            style={toolbarBtnStyle}
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
              const checkCmd = SLASH_COMMANDS.find((c) => c.label === 'Checklist');
              if (checkCmd && editorRef.current) { checkCmd.action(editorRef.current); handleEditorInput(); }
            }}
            onMouseEnter={(e) => { (e.currentTarget.style.background = 'var(--toolbar-hover)'); }}
            onMouseLeave={(e) => { (e.currentTarget.style.background = 'none'); }}
          >
            ☑
          </button>
          <button
            title="Insert code block"
            style={toolbarBtnStyle}
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
              const codeCmd = SLASH_COMMANDS.find((c) => c.label === 'Code Block');
              if (codeCmd && editorRef.current) { codeCmd.action(editorRef.current); handleEditorInput(); }
            }}
            onMouseEnter={(e) => { (e.currentTarget.style.background = 'var(--toolbar-hover)'); }}
            onMouseLeave={(e) => { (e.currentTarget.style.background = 'none'); }}
          >
            {'</>'}
          </button>
          <button
            title="Insert image"
            style={toolbarBtnStyle}
            onMouseDown={async (e) => {
              e.preventDefault();
              saveSelection();
              const imgCmd = SLASH_COMMANDS.find((c) => c.label === 'Image');
              if (imgCmd && editorRef.current) { await imgCmd.action(editorRef.current); handleEditorInput(); }
            }}
            onMouseEnter={(e) => { (e.currentTarget.style.background = 'var(--toolbar-hover)'); }}
            onMouseLeave={(e) => { (e.currentTarget.style.background = 'none'); }}
          >
            🖼️
          </button>
        </div>
      )}

      {/* Content area */}
      <div style={{ flex: 1, overflow: 'auto', padding: '0 24px 24px', position: 'relative' }}>
        {/* Meta info — upper right */}
        <div
          style={{
            position: 'absolute',
            top: 12,
            right: 24,
            textAlign: 'right',
            fontSize: 8,
            color: 'var(--text-muted)',
            lineHeight: 1.6,
            zIndex: 1,
          }}
        >
          <div>Created {createdDate}</div>
          <div>Updated {updatedDate}</div>
          <div>{wordCount} {wordCount === 1 ? 'word' : 'words'}</div>
          {tagPills.length > 0 && (
            <div style={{ display: 'flex', gap: 3, justifyContent: 'flex-end', marginTop: 2, flexWrap: 'wrap' }}>
              {tagPills.map((tag, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: 7,
                    padding: '0 5px',
                    borderRadius: 8,
                    background: 'var(--tag-bg)',
                    color: 'var(--tag-text)',
                    fontWeight: 600,
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Title */}
        {editing ? (
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              save({ name: e.target.value });
            }}
            style={{
              width: 'calc(100% - 120px)',
              fontSize: 24,
              fontWeight: 700,
              color: 'var(--heading)',
              border: 'none',
              borderBottom: '2px solid var(--primary)',
              background: 'transparent',
              padding: '18px 0 6px',
              outline: 'none',
              fontFamily: "'Lato', sans-serif",
            }}
          />
        ) : (
          <h1
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: 'var(--heading)',
              margin: 0,
              padding: '18px 120px 6px 0',
            }}
          >
            {title || 'Untitled Page'}
          </h1>
        )}

        <hr style={{ border: 'none', borderTop: '1px solid var(--stroke)', margin: '8px 0 16px' }} />

        {/* Tags editor (edit mode only) */}
        {editing && (
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 9, fontWeight: 600, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Tags
            </label>
            <input
              value={tags}
              onChange={(e) => {
                setTags(e.target.value);
                save({ tags: e.target.value });
              }}
              placeholder="comma-separated tags"
              style={{
                width: '100%',
                padding: '5px 8px',
                border: '1px solid var(--stroke)',
                borderRadius: 4,
                fontSize: 12,
                outline: 'none',
                fontFamily: "'Lato', sans-serif",
                marginTop: 2,
              }}
              onFocus={(e) => { e.target.style.borderColor = 'var(--primary)'; }}
              onBlur={(e) => { e.target.style.borderColor = 'var(--stroke)'; }}
            />
          </div>
        )}

        {/* Rich text editor / view */}
        {editing ? (
          <div style={{ position: 'relative' }}>
            <div
              key="editor"
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={handleEditorInput}
              onKeyDown={(e) => {
                // Close slash menu on escape
                if (e.key === 'Escape' && slashMenu) { setSlashMenu(null); e.preventDefault(); return; }
                handleMarkdownShortcuts(e);
              }}
              style={{
                minHeight: 350,
                padding: 16,
                border: '1.5px solid var(--stroke)',
                borderRadius: 8,
                fontFamily: "'Lato', sans-serif",
                fontSize: 14,
                lineHeight: 1.7,
                color: 'var(--body)',
                background: 'var(--surface)',
                outline: 'none',
                overflowY: 'auto',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(2,81,155,0.06)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'var(--stroke)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
            {/* Link edit popover */}
            {linkPopover && (
              <div
                style={{
                  position: 'absolute',
                  left: Math.max(0, linkPopover.x),
                  top: linkPopover.y,
                  zIndex: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 10px',
                  background: 'var(--surface)',
                  border: '1px solid var(--stroke)',
                  borderRadius: 6,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  maxWidth: 360,
                }}
                onMouseDown={(e) => e.preventDefault()}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180, color: 'var(--primary)' }}>
                  {linkPopover.el.href || linkPopover.el.getAttribute('href') || '(no url)'}
                </span>
                <button
                  title="Edit link"
                  onClick={() => handleEditLink(linkPopover.el)}
                  style={{
                    background: 'none',
                    border: '1px solid var(--stroke)',
                    borderRadius: 4,
                    cursor: 'pointer',
                    padding: '2px 8px',
                    fontSize: 11,
                    color: 'var(--primary)',
                  }}
                >
                  ✏️ Edit
                </button>
                <button
                  title="Remove link"
                  onClick={() => handleUnlink(linkPopover.el)}
                  style={{
                    background: 'none',
                    border: '1px solid var(--stroke)',
                    borderRadius: 4,
                    cursor: 'pointer',
                    padding: '2px 8px',
                    fontSize: 11,
                    color: 'var(--error)',
                  }}
                >
                  🔗✕
                </button>
              </div>
            )}
            {/* Slash command menu */}
            {slashMenu && (
              <SlashMenu
                query={slashMenu.query}
                position={slashMenu.position}
                onSelect={handleSlashSelect}
                onClose={() => setSlashMenu(null)}
              />
            )}
          </div>
        ) : (
          <div
            key="view"
            ref={viewRef}
            style={{
              fontSize: 14,
              lineHeight: 1.7,
              color: 'var(--body)',
              minHeight: 200,
            }}
          >
            {htmlRef.current.replace(/<[^>]*>/g, '').trim() ? (
              <div dangerouslySetInnerHTML={{ __html: renderWikiLinks(sanitizeHtml(htmlRef.current)) }} />
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 60,
                  color: 'var(--text-muted)',
                  gap: 12,
                }}
              >
                <span style={{ fontSize: 40 }}>📝</span>
                <span style={{ fontSize: 14 }}>This page is empty</span>
                <SecondaryButton onClick={handleStartEdit} style={{ padding: '6px 20px', fontSize: 12 }}>
                  Start Writing
                </SecondaryButton>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Backlinks section */}
      <BacklinksSection name={node.name} />

      <InsertLinkDialog
        open={linkDialogOpen}
        onInsert={handleLinkInsert}
        onCancel={() => { setLinkDialogOpen(false); setEditingLink(null); }}
        initialUrl={editingLink?.getAttribute('href') ?? undefined}
        initialDisplayText={editingLink?.textContent ?? undefined}
      />
    </div>
  );
}
