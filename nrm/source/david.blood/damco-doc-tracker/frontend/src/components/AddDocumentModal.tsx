import { useState } from 'react';
import { TextField, Button, MenuItem } from '@mui/material';
import ModalDialog from './ModalDialog';
import { createDocument } from '../services/documentService';

const DOCUMENT_TYPES = ['Policy', 'Requirement', 'Prototype', 'Test Plan', 'Test Case'];

interface AddDocumentModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export default function AddDocumentModal({ open, onClose, onCreated }: AddDocumentModalProps) {
  const [name, setName] = useState('');
  const [documentType, setDocumentType] = useState('');
  const [dateReceived, setDateReceived] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isValid = name.trim().length > 0 && documentType.length > 0 && dateReceived.length > 0;

  const handleSave = async () => {
    if (!isValid) return;
    setSaving(true);
    setError(null);
    try {
      await createDocument({
        name: name.trim(),
        documentType,
        dateReceived,
        notes: notes.trim() || undefined,
      });
      handleClose();
      onCreated();
    } catch {
      setError('Failed to create document.');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setName('');
    setDocumentType('');
    setDateReceived('');
    setNotes('');
    setError(null);
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      title="Add New Document"
      onClose={handleClose}
      actions={
        <>
          <Button onClick={handleClose} variant="outlined">Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={!isValid || saving}>
            {saving ? 'Saving…' : 'Save Document'}
          </Button>
        </>
      }
    >
      <TextField
        label="Document Name"
        required
        fullWidth
        value={name}
        onChange={(e) => setName(e.target.value)}
        slotProps={{ htmlInput: { maxLength: 255 } }}
        sx={{ mb: 2.5 }}
      />
      <TextField
        label="Document Type"
        required
        select
        fullWidth
        value={documentType}
        onChange={(e) => setDocumentType(e.target.value)}
        sx={{ mb: 2.5 }}
      >
        {DOCUMENT_TYPES.map((t) => (
          <MenuItem key={t} value={t}>{t}</MenuItem>
        ))}
      </TextField>
      <TextField
        label="Date Received"
        required
        type="date"
        fullWidth
        value={dateReceived}
        onChange={(e) => setDateReceived(e.target.value)}
        slotProps={{ inputLabel: { shrink: true } }}
        sx={{ mb: 2.5 }}
      />
      <TextField
        label="Notes"
        fullWidth
        multiline
        rows={3}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        slotProps={{ htmlInput: { maxLength: 2000 } }}
        placeholder="Optional notes…"
      />
      {error && (
        <p role="alert" style={{ color: '#F44336', marginTop: 12, fontSize: 14 }}>{error}</p>
      )}
    </ModalDialog>
  );
}
