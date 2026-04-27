import { useState } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import { useLogUpdate } from '../../hooks/useWorkItemMutations'
import { useTransitionWorkItem } from '../../hooks/useWorkItemMutations'
import { useToast } from '../../shared/ToastContext'
import { ALLOWED_TRANSITIONS } from '../../types/Enums'
import type { WorkItemStatus } from '../../types/Enums'

const MIN_CHARS = 10
const MAX_CHARS = 2000

interface LogUpdateModalProps {
  open: boolean
  onClose: () => void
  workItemId: string
  currentStatus: WorkItemStatus
}

export function LogUpdateModal({
  open,
  onClose,
  workItemId,
  currentStatus,
}: LogUpdateModalProps) {
  const [text, setText] = useState('')
  const [statusChange, setStatusChange] = useState<WorkItemStatus | ''>('')

  const logUpdate = useLogUpdate()
  const transition = useTransitionWorkItem()
  const { showToast } = useToast()

  const charCount = text.length
  const isValid = charCount >= MIN_CHARS && charCount <= MAX_CHARS
  const isOverLimit = charCount > MAX_CHARS

  const validNext = ALLOWED_TRANSITIONS[currentStatus] ?? []

  const handleClose = () => {
    setText('')
    setStatusChange('')
    onClose()
  }

  const handleSubmit = async () => {
    if (!isValid) return
    try {
      if (statusChange && statusChange !== currentStatus) {
        // Log update first, then transition
        await logUpdate.mutateAsync({ id: workItemId, dto: { entryText: text } })
        await transition.mutateAsync({ id: workItemId, dto: { toStatus: statusChange } })
        showToast(`Update logged. Status changed to ${statusChange}.`, 'success')
      } else {
        await logUpdate.mutateAsync({ id: workItemId, dto: { entryText: text } })
        showToast('Update logged.', 'success')
      }
      handleClose()
    } catch {
      showToast('Failed to log update.', 'error')
    }
  }

  const isPending = logUpdate.isPending || transition.isPending

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="log-update-title"
    >
      <DialogTitle id="log-update-title" sx={{ fontWeight: 700 }}>
        Log Update
      </DialogTitle>

      <DialogContent dividers>
        <TextField
          label="Update text"
          required
          fullWidth
          multiline
          minRows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus
          error={isOverLimit || (text.length > 0 && charCount < MIN_CHARS)}
          helperText={`${charCount} / ${MAX_CHARS} chars (min ${MIN_CHARS})`}
          FormHelperTextProps={{
            sx: {
              color:
                isOverLimit || (text.length > 0 && charCount < MIN_CHARS)
                  ? 'error.main'
                  : 'text.secondary',
            },
          }}
          inputProps={{ maxLength: MAX_CHARS + 50 }}
          sx={{ mb: 2.5 }}
        />

        {/* Optional status change */}
        {validNext.length > 0 && (
          <FormControl fullWidth size="small">
            <InputLabel>Also change status (optional)</InputLabel>
            <Select
              value={statusChange}
              label="Also change status (optional)"
              onChange={(e) => setStatusChange(e.target.value as WorkItemStatus | '')}
            >
              <MenuItem value="">
                <Typography color="text.secondary">No status change</Typography>
              </MenuItem>
              {validNext.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose} disabled={isPending}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={!isValid || isPending}
          startIcon={isPending ? <CircularProgress size={16} /> : undefined}
        >
          Submit
        </Button>
      </DialogActions>
    </Dialog>
  )
}
