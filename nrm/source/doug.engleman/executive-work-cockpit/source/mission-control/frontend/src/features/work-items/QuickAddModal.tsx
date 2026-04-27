import { useState } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import ToggleButton from '@mui/material/ToggleButton'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'
import { useCreateWorkItem } from '../../hooks/useWorkItemMutations'
import { useToast } from '../../shared/ToastContext'
import type { WorkItemPriority } from '../../types/Enums'

const PRIORITIES: WorkItemPriority[] = ['High', 'Medium', 'Low']

interface QuickAddModalProps {
  open: boolean
  onClose: () => void
}

export function QuickAddModal({ open, onClose }: QuickAddModalProps) {
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<WorkItemPriority>('Medium')
  const [sourceOrigin, setSourceOrigin] = useState('')
  const [description, setDescription] = useState('')
  const [assigneeName, setAssigneeName] = useState('')
  const [cadence, setCadence] = useState<string>('')
  const [dueDate, setDueDate] = useState<string>('')

  const createItem = useCreateWorkItem()
  const { showToast } = useToast()

  const handleClose = () => {
    // Reset form
    setTitle('')
    setPriority('Medium')
    setSourceOrigin('')
    setDescription('')
    setAssigneeName('')
    setCadence('')
    setDueDate('')
    onClose()
  }

  const handleSubmit = async () => {
    if (!title.trim()) return
    try {
      await createItem.mutateAsync({
        title: title.trim(),
        priority,
        sourceOrigin: sourceOrigin || undefined,
        description: description || undefined,
        assigneeName: assigneeName || undefined,
        expectedUpdateCadenceDays: cadence ? Number(cadence) : undefined,
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      })
      showToast('Work item created.', 'success')
      handleClose()
    } catch {
      showToast('Failed to create work item.', 'error')
    }
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="quick-add-title"
    >
      <DialogTitle id="quick-add-title" sx={{ fontWeight: 700 }}>
        New Work Item
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.5}>
          {/* Title */}
          <TextField
            label="Title"
            required
            fullWidth
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            inputProps={{ maxLength: 200, 'aria-required': true }}
          />

          {/* Priority */}
          <div>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
              Priority
            </Typography>
            <ToggleButtonGroup
              value={priority}
              exclusive
              onChange={(_, val) => val && setPriority(val)}
              size="small"
              aria-label="Priority"
            >
              {PRIORITIES.map((p) => (
                <ToggleButton key={p} value={p} aria-label={p}>
                  {p}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>

          {/* Source / Origin */}
          <TextField
            label="Source / Origin"
            fullWidth
            value={sourceOrigin}
            onChange={(e) => setSourceOrigin(e.target.value)}
            placeholder="e.g. Board meeting, Email from CFO"
            inputProps={{ maxLength: 500 }}
          />

          {/* Description */}
          <TextField
            label="Description"
            fullWidth
            multiline
            minRows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            inputProps={{ maxLength: 4000 }}
          />

          {/* Assignee (shows cadence when filled) */}
          <TextField
            label="Assignee Name"
            fullWidth
            value={assigneeName}
            onChange={(e) => setAssigneeName(e.target.value)}
            placeholder="Display name of the delegatee"
            inputProps={{ maxLength: 200 }}
          />

          {assigneeName && (
            <TextField
              label="Expected Update Cadence (days)"
              fullWidth
              type="number"
              value={cadence}
              onChange={(e) => setCadence(e.target.value)}
              inputProps={{ min: 1, max: 365 }}
              helperText="How often should this item be updated?"
            />
          )}

          {/* Due Date */}
          <TextField
            label="Due Date"
            fullWidth
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            helperText="Optional — leave blank if no due date"
          />
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose} disabled={createItem.isPending}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={!title.trim() || createItem.isPending}
          startIcon={createItem.isPending ? <CircularProgress size={16} /> : undefined}
        >
          Create Item
        </Button>
      </DialogActions>
    </Dialog>
  )
}
