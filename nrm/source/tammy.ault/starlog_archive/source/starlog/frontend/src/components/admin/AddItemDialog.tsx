import { useState, useEffect } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Box from '@mui/material/Box';

// ── Types ──

export interface FieldDef {
  name: string;
  label: string;
  type: 'text' | 'select';
  options?: { value: string; label: string }[];
  required?: boolean;
  visible?: (values: Record<string, string>) => boolean;
}

interface AddItemDialogProps {
  open: boolean;
  title: string;
  fields: FieldDef[];
  onSave: (values: Record<string, string>) => void;
  onCancel: () => void;
  saving?: boolean;
}

// ── Component ──

export function AddItemDialog({
  open,
  title,
  fields,
  onSave,
  onCancel,
  saving = false,
}: AddItemDialogProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      const initial: Record<string, string> = {};
      for (const f of fields) {
        initial[f.name] = '';
      }
      setValues(initial);
      setErrors({});
    }
  }, [open, fields]);

  const handleChange = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const handleSubmit = () => {
    const newErrors: Record<string, string> = {};
    for (const field of fields) {
      const visible = field.visible ? field.visible(values) : true;
      if (visible && field.required && !values[field.name]?.trim()) {
        newErrors[field.name] = `${field.label} is required`;
      }
    }
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    onSave(values);
  };

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      maxWidth="sm"
      fullWidth
      aria-labelledby="add-item-dialog-title"
    >
      <DialogTitle id="add-item-dialog-title">{title}</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          {fields.map((field) => {
            const visible = field.visible ? field.visible(values) : true;
            if (!visible) return null;

            if (field.type === 'select') {
              return (
                <TextField
                  key={field.name}
                  select
                  label={field.label}
                  value={values[field.name] ?? ''}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  error={Boolean(errors[field.name])}
                  helperText={errors[field.name]}
                  required={field.required}
                  fullWidth
                  size="small"
                >
                  {field.options?.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </TextField>
              );
            }

            return (
              <TextField
                key={field.name}
                label={field.label}
                value={values[field.name] ?? ''}
                onChange={(e) => handleChange(field.name, e.target.value)}
                error={Boolean(errors[field.name])}
                helperText={errors[field.name]}
                required={field.required}
                fullWidth
                size="small"
              />
            );
          })}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancel} variant="outlined" disabled={saving}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={saving}
        >
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
