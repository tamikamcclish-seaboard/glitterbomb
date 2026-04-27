import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material'
import { InactivateReportPayload, UsdaReport } from '../types/reports'
import { useNotification } from '../context/NotificationContext'

export interface InactivateModalProps {
  open: boolean
  report: UsdaReport | null
  onClose: () => void
  onSuccess: () => void
  inactivateReport: (reportId: string, payload: InactivateReportPayload) => Promise<void>
}

export default function InactivateModal({
  open,
  report,
  onClose,
  onSuccess,
  inactivateReport,
}: InactivateModalProps) {
  const { showNotification } = useNotification()
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitAttempted, setSubmitAttempted] = useState(false)

  const handleClose = () => {
    setReason('')
    setSubmitting(false)
    setSubmitAttempted(false)
    onClose()
  }

  const handleConfirm = async () => {
    setSubmitAttempted(true)
    if (reason.length < 10) return
    setSubmitting(true)
    try {
      await inactivateReport(report!.reportId, { reason })
      showNotification(
        'success',
        'Report Inactivated',
        `"${report!.reportName}" has been inactivated.`
      )
      onSuccess()
      handleClose()
    } catch (err) {
      showNotification(
        'error',
        'Inactivation Failed',
        err instanceof Error ? err.message : 'An unexpected error occurred.'
      )
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Inactivate Report</DialogTitle>
      <DialogContent dividers>
        {report !== null && (
          <>
            <Alert severity="warning">
              This will stop sourcing this report from USDA. The action is permanent.
            </Alert>
            <Box
              sx={{
                bgcolor: '#F3F9FF',
                border: '1px solid #02519B',
                borderRadius: 1,
                p: 1.5,
                my: 2,
              }}
            >
              <Typography variant="subtitle2">{report.reportName}</Typography>
            </Box>
            <TextField
              label="Reason for inactivation"
              multiline
              rows={4}
              fullWidth
              value={reason}
              onChange={e => setReason(e.target.value)}
              inputProps={{ maxLength: 500 }}
              error={submitAttempted && reason.length < 10}
              FormHelperTextProps={{
                sx: reason.length >= 10 ? { color: 'success.main' } : { color: 'error.main' },
              }}
              helperText={`${reason.length}/500 characters`}
            />
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={handleClose} disabled={submitting}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={handleConfirm}
          disabled={reason.length < 10 || submitting}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          Confirm Inactivation
        </Button>
      </DialogActions>
    </Dialog>
  )
}
