import { useState, useEffect, useRef } from 'react';
import { Modal } from './ui/Modal';
import { PrimaryButton } from './ui/PrimaryButton';
import { SecondaryButton } from './ui/SecondaryButton';

interface InsertLinkDialogProps {
  open: boolean;
  onInsert: (url: string, displayText: string) => void;
  onCancel: () => void;
  initialUrl?: string;
  initialDisplayText?: string;
}

function fileNameFromPath(path: string): string {
  const sep = path.includes('\\') ? '\\' : '/';
  return path.split(sep).pop() ?? path;
}

export function InsertLinkDialog({ open, onInsert, onCancel, initialUrl, initialDisplayText }: InsertLinkDialogProps) {
  const [url, setUrl] = useState('');
  const [displayText, setDisplayText] = useState('');
  const [autoName, setAutoName] = useState(true);
  const urlRef = useRef<HTMLInputElement>(null);
  const isEdit = !!(initialUrl || initialDisplayText);

  useEffect(() => {
    if (open) {
      setUrl(initialUrl ?? '');
      setDisplayText(initialDisplayText ?? '');
      setAutoName(!initialDisplayText);
      setTimeout(() => urlRef.current?.focus(), 100);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-derive display text from URL/path when user hasn't overridden
  useEffect(() => {
    if (!autoName) return;
    if (!url.trim()) {
      setDisplayText('');
      return;
    }
    try {
      const parsed = new URL(url);
      // Use hostname + pathname for web URLs
      const nice = parsed.hostname + (parsed.pathname !== '/' ? parsed.pathname : '');
      setDisplayText(nice);
    } catch {
      // Likely a file path — use filename
      setDisplayText(fileNameFromPath(url));
    }
  }, [url, autoName]);

  const handlePickFile = async () => {
    const filePath = await window.linkerAPI.pickFile();
    if (filePath) {
      setUrl(filePath);
      if (autoName) {
        setDisplayText(fileNameFromPath(filePath));
      }
    }
  };

  const handleDisplayTextChange = (value: string) => {
    setAutoName(false);
    setDisplayText(value);
  };

  const handleInsert = () => {
    if (!url.trim()) return;
    const text = displayText.trim() || url.trim();
    onInsert(url.trim(), text);
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '8px 10px',
    border: '1.5px solid var(--stroke)',
    borderRadius: 6,
    fontSize: 13,
    outline: 'none',
    fontFamily: "'Lato', sans-serif",
    boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-secondary)',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  };

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={isEdit ? 'Edit Link' : 'Insert Link'}
      footer={
        <>
          <SecondaryButton onClick={onCancel} style={{ padding: '6px 16px', fontSize: 12 }}>
            Cancel
          </SecondaryButton>
          <PrimaryButton
            onClick={handleInsert}
            style={{ padding: '6px 16px', fontSize: 12, opacity: url.trim() ? 1 : 0.5 }}
          >
            {isEdit ? 'Update' : 'Insert'}
          </PrimaryButton>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* URL / File path */}
        <div>
          <label style={labelStyle}>URL or File Path</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              ref={urlRef}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com or file path"
              style={{ ...inputStyle, flex: 1 }}
              onFocus={(e) => { e.target.style.borderColor = 'var(--primary)'; }}
              onBlur={(e) => { e.target.style.borderColor = 'var(--stroke)'; }}
              onKeyDown={(e) => { if (e.key === 'Enter') handleInsert(); }}
            />
            <SecondaryButton
              onClick={handlePickFile}
              style={{ padding: '6px 12px', fontSize: 11, whiteSpace: 'nowrap' }}
            >
              📁 Browse
            </SecondaryButton>
          </div>
        </div>

        {/* Display text */}
        <div>
          <label style={labelStyle}>Display Text</label>
          <input
            value={displayText}
            onChange={(e) => handleDisplayTextChange(e.target.value)}
            placeholder="Text shown in wiki (defaults to filename)"
            style={inputStyle}
            onFocus={(e) => { e.target.style.borderColor = 'var(--primary)'; }}
            onBlur={(e) => { e.target.style.borderColor = 'var(--stroke)'; }}
            onKeyDown={(e) => { if (e.key === 'Enter') handleInsert(); }}
          />
          {autoName && url.trim() && (
            <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 3 }}>
              Auto-derived from {url.includes('://') ? 'URL' : 'file name'} — type to override
            </div>
          )}
        </div>

        {/* Preview */}
        {url.trim() && (
          <div
            style={{
              padding: '8px 12px',
              background: 'var(--surface-sunken)',
              borderRadius: 6,
              fontSize: 12,
              color: 'var(--text-secondary)',
            }}
          >
            <span style={{ fontWeight: 600 }}>Preview: </span>
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              style={{ color: 'var(--primary)', textDecoration: 'underline' }}
            >
              {displayText || url}
            </a>
            <div style={{ fontSize: 10, color: 'var(--text-tertiary)', marginTop: 2, wordBreak: 'break-all' }}>
              → {url}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
