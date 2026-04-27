import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
  Zoom,
  type SelectChangeEvent,
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import UndoIcon from '@mui/icons-material/Undo';
import ReplayIcon from '@mui/icons-material/Replay';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import type { Task, UpdateTaskInput, TeamMember } from '../types/task';

interface TaskDetailModalProps {
  open: boolean;
  task: Task | null;
  onClose: () => void;
  users: TeamMember[];
  onUpdated: (id: number, input: UpdateTaskInput) => Promise<Task>;
  onStatusChange: (id: number, status: string) => Promise<Task>;
  onDelete: (task: Task) => void;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function TaskDetailModal({
  open,
  task,
  onClose,
  users,
  onUpdated,
  onStatusChange,
  onDelete,
}: TaskDetailModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [dueDate, setDueDate] = useState('');
  const [assignee, setAssignee] = useState('');
  const [titleError, setTitleError] = useState('');
  const [saving, setSaving] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);

  useEffect(() => {
    if (task && open) {
      setTitle(task.title);
      setDescription(task.description ?? '');
      setPriority(task.priority);
      setDueDate(task.due_date ?? '');
      setAssignee(task.assignee ?? '');
      setTitleError('');
      setSaving(false);
      setChangingStatus(false);
    }
  }, [task, open]);

  if (!task) return null;

  const handleSave = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError('Title is required');
      return;
    }

    setSaving(true);
    try {
      const input: UpdateTaskInput = {
        title: trimmedTitle,
        description: description.trim() || null,
        priority,
        due_date: dueDate || null,
        assignee: assignee || null,
      };
      await onUpdated(task.id, input);
      onClose();
    } catch {
      // Parent handles error toast
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    setChangingStatus(true);
    try {
      await onStatusChange(task.id, newStatus);
      onClose();
    } catch {
      // Parent handles error toast
    } finally {
      setChangingStatus(false);
    }
  };

  const busy = saving || changingStatus;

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
      aria-labelledby="detail-task-title"
    >
      <DialogTitle id="detail-task-title">Edit Task</DialogTitle>

      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
        {/* Editable fields */}
        <TextField
          label="Title"
          required
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (titleError) setTitleError('');
          }}
          error={!!titleError}
          helperText={titleError}
          inputProps={{ maxLength: 200 }}
          autoFocus
          fullWidth
          sx={{ mt: 1 }}
        />

        <TextField
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          multiline
          minRows={3}
          maxRows={6}
          inputProps={{ maxLength: 2000 }}
          fullWidth
        />

        <FormControl fullWidth>
          <InputLabel id="detail-priority-label">Priority</InputLabel>
          <Select
            labelId="detail-priority-label"
            label="Priority"
            value={priority}
            onChange={(e: SelectChangeEvent) =>
              setPriority(e.target.value as 'High' | 'Medium' | 'Low')
            }
          >
            <MenuItem value="High">High</MenuItem>
            <MenuItem value="Medium">Medium</MenuItem>
            <MenuItem value="Low">Low</MenuItem>
          </Select>
        </FormControl>

        <TextField
          label="Due Date"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
          fullWidth
        />

        <FormControl fullWidth>
          <InputLabel id="detail-assignee-label">Assignee</InputLabel>
          <Select
            labelId="detail-assignee-label"
            label="Assignee"
            value={assignee}
            onChange={(e: SelectChangeEvent) => setAssignee(e.target.value)}
          >
            <MenuItem value="">Unassigned</MenuItem>
            {users.map((u) => (
              <MenuItem key={u.email} value={u.name}>
                {u.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* Status transitions */}
        <Divider />
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Status: {task.status}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {task.status === 'To Do' && (
              <Button
                variant="contained"
                color="primary"
                size="small"
                startIcon={<PlayArrowIcon />}
                disabled={busy}
                onClick={() => handleStatusChange('In Progress')}
              >
                Start Working
              </Button>
            )}
            {task.status === 'In Progress' && (
              <>
                <Button
                  variant="contained"
                  color="success"
                  size="small"
                  startIcon={<CheckCircleIcon />}
                  disabled={busy}
                  onClick={() => handleStatusChange('Done')}
                >
                  Complete
                </Button>
                <Button
                  variant="outlined"
                  color="secondary"
                  size="small"
                  startIcon={<UndoIcon />}
                  disabled={busy}
                  onClick={() => handleStatusChange('To Do')}
                >
                  Revert to To Do
                </Button>
              </>
            )}
            {task.status === 'Done' && (
              <Button
                variant="outlined"
                color="primary"
                size="small"
                startIcon={<ReplayIcon />}
                disabled={busy}
                onClick={() => handleStatusChange('In Progress')}
              >
                Reopen
              </Button>
            )}
          </Box>
        </Box>

        {/* Metadata */}
        <Divider />
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Typography variant="caption" color="text.secondary">
            Created by: {task.created_by}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Created: {formatDateTime(task.created_at)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Updated: {formatDateTime(task.updated_at)}
          </Typography>
        </Box>

        {/* Delete */}
        <Button
          variant="outlined"
          color="error"
          startIcon={<DeleteOutlineIcon />}
          onClick={() => onDelete(task)}
          disabled={busy}
          sx={{ alignSelf: 'flex-start' }}
        >
          Delete Task
        </Button>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="secondary" disabled={busy}>
          Cancel
        </Button>
        <Button onClick={handleSave} variant="contained" disabled={busy}>
          {saving ? 'Saving…' : 'Save Changes'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
