import { useState, useEffect } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Zoom,
  type SelectChangeEvent,
} from '@mui/material';
import type { Task, CreateTaskInput, TeamMember } from '../types/task';

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
  users: TeamMember[];
  onCreated: (input: CreateTaskInput) => Promise<Task>;
}

const INITIAL_FORM: CreateTaskInput = {
  title: '',
  description: '',
  priority: 'Medium',
  due_date: '',
  assignee: '',
};

export default function CreateTaskModal({
  open,
  onClose,
  users,
  onCreated,
}: CreateTaskModalProps) {
  const [form, setForm] = useState<CreateTaskInput>({ ...INITIAL_FORM });
  const [titleError, setTitleError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setForm({ ...INITIAL_FORM });
      setTitleError('');
      setSubmitting(false);
    }
  }, [open]);

  const handleTextChange = (field: keyof CreateTaskInput) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (field === 'title' && titleError) setTitleError('');
  };

  const handleSelectChange = (field: keyof CreateTaskInput) => (
    e: SelectChangeEvent,
  ) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async () => {
    const trimmedTitle = form.title?.trim() ?? '';
    if (!trimmedTitle) {
      setTitleError('Title is required');
      return;
    }

    setSubmitting(true);
    try {
      const input: CreateTaskInput = {
        title: trimmedTitle,
        ...(form.description?.trim() && { description: form.description.trim() }),
        ...(form.priority && { priority: form.priority }),
        ...(form.due_date && { due_date: form.due_date }),
        ...(form.assignee && { assignee: form.assignee }),
      };
      await onCreated(input);
      onClose();
    } catch {
      // Parent handles error toast
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      TransitionComponent={Zoom}
      TransitionProps={{ timeout: 300 }}
      slotProps={{
        backdrop: {
          sx: { backdropFilter: 'blur(4px)' },
        },
      }}
      aria-labelledby="create-task-title"
    >
      <DialogTitle id="create-task-title">Create New Task</DialogTitle>

      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
        <TextField
          label="Title"
          required
          value={form.title ?? ''}
          onChange={handleTextChange('title')}
          error={!!titleError}
          helperText={titleError}
          inputProps={{ maxLength: 200 }}
          autoFocus
          fullWidth
          sx={{ mt: 1 }}
        />

        <TextField
          label="Description"
          value={form.description ?? ''}
          onChange={handleTextChange('description')}
          multiline
          minRows={3}
          maxRows={6}
          inputProps={{ maxLength: 2000 }}
          fullWidth
        />

        <FormControl fullWidth>
          <InputLabel id="create-priority-label">Priority</InputLabel>
          <Select
            labelId="create-priority-label"
            label="Priority"
            value={form.priority ?? 'Medium'}
            onChange={handleSelectChange('priority')}
          >
            <MenuItem value="High">High</MenuItem>
            <MenuItem value="Medium">Medium</MenuItem>
            <MenuItem value="Low">Low</MenuItem>
          </Select>
        </FormControl>

        <TextField
          label="Due Date"
          type="date"
          value={form.due_date ?? ''}
          onChange={handleTextChange('due_date')}
          slotProps={{ inputLabel: { shrink: true } }}
          fullWidth
        />

        <FormControl fullWidth>
          <InputLabel id="create-assignee-label">Assignee</InputLabel>
          <Select
            labelId="create-assignee-label"
            label="Assignee"
            value={form.assignee ?? ''}
            onChange={handleSelectChange('assignee')}
          >
            <MenuItem value="">Unassigned</MenuItem>
            {users.map((u) => (
              <MenuItem key={u.email} value={u.name}>
                {u.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="secondary" disabled={submitting}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={submitting}
        >
          {submitting ? 'Creating…' : 'Create'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
