import { useState } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { useTransitionWorkItem } from '../../hooks/useWorkItemMutations'
import { useToast } from '../../shared/ToastContext'

const MIN_CHARS = 10
const MAX_CHARS = 500

interface HoldReasonModalProps {
  open: boolean
  onClose: () => void
  workItemId: string
  /** Optional snapshot displayed to user for context */
  contextSnapshot?: {
    assigneeName: string | null
    priority: string
    status: string
  }
}

export function HoldReasonModal({
  open,
  onClose,
  workItemId,
  contextSnapshot,
}: HoldReasonModalProps) {
  const [reason, setReason] = useState('')
  const transition = useTransitionWorkItem()
  const { showToast } = useToast()

  const charCount = reason.length
  const isValid = charCount >= MIN_CHARS && charCount <= MAX_CHARS
  const isOverLimit = charCount > MAX_CHARS

  const handleClose = () => {
    setReason('')
    onClose()
  }

  const handleSubmit = async () => {
    if (!isValid) return
    try {
      await transition.mutateAsync({
        id: workItemId,
        dto: { toStatus: 'On Hold', holdReason: reason },
      })
      showToast('Item placed On Hold.', 'success')
      handleClose()
    } catch {
      showToast('Failed to place item On Hold.', 'error')
    }
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="hold-reason-title"
    >
      <DialogTitle id="hold-reason-title" sx={{ fontWeight: 700 }}>
        Place On Hold
      </DialogTitle>

      <DialogContent dividers>
        {/* Context snapshot */}
        {contextSnapshot && (
          <Box
            sx={{
              bgcolor: '#f5f5f5',
              border: '1px solid #e0e0e0',
              borderRadius: 1,
              p: 1.5,
              mb: 2,
            }}
          >
            <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
              Current context snapshot
            </Typography>
            <Typography variant="body2">
              Status: <strong>{contextSnapshot.status}</strong> · Priority:{' '}
              <strong>{contextSnapshot.priority}</strong> · Assignee:{' '}
              <strong>{contextSnapshot.assigneeName ?? 'Unassigned'}</strong>
            </Typography>
          </Box>
        )}

        <TextField
          label="Hold reason"
          required
          fullWidth
          multiline
          minRows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          autoFocus
          error={isOverLimit || (reason.length > 0 && charCount < MIN_CHARS)}
          helperText={`${charCount} / ${MAX_CHARS} chars (min ${MIN_CHARS})`}
          FormHelperTextProps={{
            sx: { color: isOverLimit || (reason.length > 0 && charCount < MIN_CHARS) ? 'error.main' : 'text.secondary' },
          }}
          inputProps={{ maxLength: MAX_CHARS + 50, 'aria-required': true }}
        />
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose} disabled={transition.isPending}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={!isValid || transition.isPending}
          startIcon={transition.isPending ? <CircularProgress size={16} /> : undefined}
        >
          Confirm Hold
        </Button>
      </DialogActions>
    </Dialog>
  )
}
