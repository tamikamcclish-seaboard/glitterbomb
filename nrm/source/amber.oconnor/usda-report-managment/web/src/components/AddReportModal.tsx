import { useState } from 'react'
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  TextField,
  Typography,
} from '@mui/material'
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline'
import ScheduleIcon from '@mui/icons-material/Schedule'
import { AddReportFormValues, AddReportPayload, TriggerResponse, UsdaReport } from '../types/reports'
import { ApiError } from '../api/apiClient'
import { useNotification } from '../context/NotificationContext'

export interface AddReportModalProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  addReport: (payload: AddReportPayload) => Promise<UsdaReport>
  triggerReport: (reportId: string) => Promise<TriggerResponse>
}

const INITIAL_FORM: AddReportFormValues = {
  reportName: '',
  reportProgram: '',
  usdaCategory: '',
  sourceUrl: '',
  description: '',
  frequency: '',
  dataStartDate: '',
}

type FormErrors = Partial<Record<keyof AddReportFormValues, string>>

function validate(values: AddReportFormValues): FormErrors {
  const errors: FormErrors = {}

  if (!values.reportName.trim()) {
    errors.reportName = 'Report Name is required.'
  } else if (values.reportName.length > 200) {
    errors.reportName = 'Report Name must be 200 characters or fewer.'
  }

  if (!values.reportProgram) {
    errors.reportProgram = 'Report Program is required.'
  }

  if (!values.usdaCategory.trim()) {
    errors.usdaCategory = 'USDA Category is required.'
  } else if (values.usdaCategory.length > 100) {
    errors.usdaCategory = 'USDA Category must be 100 characters or fewer.'
  }

  if (!values.sourceUrl.trim()) {
    errors.sourceUrl = 'Source URL is required.'
  } else if (!values.sourceUrl.startsWith('https://')) {
    errors.sourceUrl = 'Source URL must start with https://.'
  }

  if (values.description.length > 1000) {
    errors.description = 'Description must be 1000 characters or fewer.'
  }

  if (!values.frequency) {
    errors.frequency = 'Frequency is required.'
  }

  if (!values.dataStartDate) {
    errors.dataStartDate = 'Data Start Date is required.'
  }

  return errors
}

export default function AddReportModal({ open, onClose, onSuccess, addReport, triggerReport }: AddReportModalProps) {
  const { showNotification } = useNotification()
  const [step, setStep] = useState<1 | 2>(1)
  const [createdReportId, setCreatedReportId] = useState<string | null>(null)
  const [formValues, setFormValues] = useState<AddReportFormValues>(INITIAL_FORM)
  const [formErrors, setFormErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [runChoice, setRunChoice] = useState<'run_now' | 'schedule' | null>(null)
  const [confirming, setConfirming] = useState(false)

  const handleClose = () => {
    setStep(1)
    setFormValues(INITIAL_FORM)
    setFormErrors({})
    setCreatedReportId(null)
    setRunChoice(null)
    setConfirming(false)
    onClose()
  }

  const handleConfirm = async () => {
    setConfirming(true)
    try {
      if (runChoice === 'run_now') {
        try {
          const result = await triggerReport(createdReportId!)
          showNotification(
            'success',
            'Report Added',
            result.runId
              ? `Notebook triggered. Job ID: ${result.runId}`
              : 'Report added and notebook triggered.'
          )
        } catch {
          showNotification(
            'warning',
            'Report Added',
            'Report saved, but notebook trigger failed. It will run on the next scheduled cycle.'
          )
        }
      } else {
        showNotification(
          'success',
          'Report Added',
          'Report saved. It will be processed on the next scheduled ingestion run.'
        )
      }
      onSuccess()
      handleClose()
    } finally {
      setConfirming(false)
    }
  }

  const handleChange = (field: keyof AddReportFormValues, value: string) => {
    setFormValues(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async () => {
    const errors = validate(formValues)
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setSubmitting(true)
    try {
      const payload: AddReportPayload = {
        reportName: formValues.reportName.trim(),
        reportProgram: formValues.reportProgram as AddReportPayload['reportProgram'],
        usdaCategory: formValues.usdaCategory.trim(),
        sourceUrl: formValues.sourceUrl.trim(),
        description: formValues.description.trim(),
        frequency: formValues.frequency as AddReportPayload['frequency'],
        dataStartDate: formValues.dataStartDate,
      }
      const report = await addReport(payload)
      setCreatedReportId(report.reportId)
      setStep(2)
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setFormErrors(prev => ({
          ...prev,
          reportName: 'A report with this name already exists.',
        }))
      } else {
        showNotification(
          'error',
          'Save failed',
          err instanceof Error ? err.message : 'An unexpected error occurred.'
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      {step === 1 ? (
        <>
          <DialogTitle>Add USDA Report — Step 1 of 2</DialogTitle>
          <DialogContent dividers>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
              <TextField
                label="Report Name"
                value={formValues.reportName}
                onChange={e => handleChange('reportName', e.target.value)}
                error={Boolean(formErrors.reportName)}
                helperText={formErrors.reportName}
                fullWidth
                required
                inputProps={{ maxLength: 200 }}
              />

              <FormControl fullWidth required error={Boolean(formErrors.reportProgram)}>
                <InputLabel id="program-label">Report Program</InputLabel>
                <Select
                  labelId="program-label"
                  label="Report Program"
                  value={formValues.reportProgram}
                  onChange={e => handleChange('reportProgram', e.target.value)}
                >
                  <MenuItem value="MPR">MPR</MenuItem>
                  <MenuItem value="MARS">MARS</MenuItem>
                </Select>
                {formErrors.reportProgram && (
                  <FormHelperText>{formErrors.reportProgram}</FormHelperText>
                )}
              </FormControl>

              <TextField
                label="USDA Category"
                value={formValues.usdaCategory}
                onChange={e => handleChange('usdaCategory', e.target.value)}
                error={Boolean(formErrors.usdaCategory)}
                helperText={formErrors.usdaCategory}
                fullWidth
                required
                inputProps={{ maxLength: 100 }}
              />

              <TextField
                label="Source URL"
                value={formValues.sourceUrl}
                onChange={e => handleChange('sourceUrl', e.target.value)}
                error={Boolean(formErrors.sourceUrl)}
                helperText={formErrors.sourceUrl}
                fullWidth
                required
              />

              <TextField
                label="Description"
                value={formValues.description}
                onChange={e => handleChange('description', e.target.value)}
                error={Boolean(formErrors.description)}
                helperText={formErrors.description}
                fullWidth
                multiline
                rows={3}
                inputProps={{ maxLength: 1000 }}
              />

              <FormControl fullWidth required error={Boolean(formErrors.frequency)}>
                <InputLabel id="frequency-label">Frequency</InputLabel>
                <Select
                  labelId="frequency-label"
                  label="Frequency"
                  value={formValues.frequency}
                  onChange={e => handleChange('frequency', e.target.value)}
                >
                  <MenuItem value="Daily">Daily</MenuItem>
                  <MenuItem value="Weekly">Weekly</MenuItem>
                  <MenuItem value="Monthly">Monthly</MenuItem>
                  <MenuItem value="Quarterly">Quarterly</MenuItem>
                  <MenuItem value="Annually">Annually</MenuItem>
                  <MenuItem value="As Released">As Released</MenuItem>
                </Select>
                {formErrors.frequency && (
                  <FormHelperText>{formErrors.frequency}</FormHelperText>
                )}
              </FormControl>

              <TextField
                label="Data Start Date"
                type="date"
                value={formValues.dataStartDate}
                onChange={e => handleChange('dataStartDate', e.target.value)}
                error={Boolean(formErrors.dataStartDate)}
                helperText={formErrors.dataStartDate}
                fullWidth
                required
                InputLabelProps={{ shrink: true }}
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button variant="outlined" onClick={handleClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={submitting}
              startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
            >
              Save & Continue →
            </Button>
          </DialogActions>
        </>
      ) : (
        <>
          <DialogTitle>Add USDA Report — Step 2 of 2</DialogTitle>
          <DialogContent dividers>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              How would you like to process this report?
            </Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Paper
                onClick={() => setRunChoice('run_now')}
                sx={{
                  flex: 1,
                  p: 2,
                  cursor: 'pointer',
                  border: runChoice === 'run_now' ? '2px solid #02519B' : '2px solid transparent',
                  backgroundColor: runChoice === 'run_now' ? '#F3F9FF' : '#fff',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <PlayCircleOutlineIcon sx={{ fontSize: 48, color: 'primary.main' }} />
                <Typography variant="subtitle1" fontWeight={600}>Run Now</Typography>
                <Typography variant="body2" color="text.secondary" align="center">
                  Trigger the Fabric ingestion notebook immediately for this report.
                </Typography>
              </Paper>
              <Paper
                onClick={() => setRunChoice('schedule')}
                sx={{
                  flex: 1,
                  p: 2,
                  cursor: 'pointer',
                  border: runChoice === 'schedule' ? '2px solid #02519B' : '2px solid transparent',
                  backgroundColor: runChoice === 'schedule' ? '#F3F9FF' : '#fff',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <ScheduleIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
                <Typography variant="subtitle1" fontWeight={600}>Schedule</Typography>
                <Typography variant="body2" color="text.secondary" align="center">
                  Add to the regular ingestion schedule. The notebook will run on the next scheduled cycle.
                </Typography>
              </Paper>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button variant="outlined" onClick={handleClose} disabled={confirming}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleConfirm}
              disabled={runChoice === null || confirming}
              startIcon={confirming ? <CircularProgress size={16} color="inherit" /> : undefined}
            >
              Confirm
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  )
}
