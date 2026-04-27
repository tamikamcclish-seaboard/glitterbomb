import { useState } from 'react'
import {
  Box,
  Button,
  CircularProgress,
  GlobalStyles,
  Typography,
} from '@mui/material'
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline'
import BlockIcon from '@mui/icons-material/Block'
import ClearIcon from '@mui/icons-material/Clear'
import { UsdaReport } from '../types/reports'
import { useNotification } from '../context/NotificationContext'

interface BulkActionBarProps {
  selectedIds: Set<string>
  reports: UsdaReport[]
  onDeactivate?: (report: UsdaReport) => void
  triggerReport: (reportId: string) => Promise<{ triggered: boolean; runId: string | null }>
  onClear: () => void
}

export default function BulkActionBar({
  selectedIds,
  reports,
  onDeactivate,
  triggerReport,
  onClear,
}: BulkActionBarProps) {
  const { showNotification } = useNotification()
  const [running, setRunning] = useState(false)

  if (selectedIds.size === 0) return null

  const count = selectedIds.size

  const handleRunSelected = async () => {
    setRunning(true)
    try {
      const results = await Promise.all(
        Array.from(selectedIds).map(id => triggerReport(id))
      )
      const runIds = results.map(r => r.runId).filter(Boolean) as string[]
      showNotification(
        'success',
        'Notebook Triggered',
        `Triggered ${count} report(s). Job IDs: ${runIds.join(', ') || 'N/A'}`
      )
    } finally {
      setRunning(false)
    }
  }

  const handleDeactivateSelected = () => {
    if (count === 1) {
      const id = Array.from(selectedIds)[0]
      const report = reports.find(r => r.reportId === id)
      if (report) onDeactivate?.(report)
    } else {
      showNotification(
        'warning',
        'One at a Time',
        'Please deactivate reports one at a time to provide individual reasons.'
      )
    }
  }

  return (
    <>
      <GlobalStyles
        styles={{
          '@keyframes fadeUp': {
            from: { opacity: 0, transform: 'translateY(8px)' },
            to: { opacity: 1, transform: 'translateY(0)' },
          },
        }}
      />
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          p: 1.5,
          backgroundColor: '#EFF6FF',
          borderTop: '1px solid #BFDBFE',
          borderRadius: 1,
          mb: 1,
          animation: 'fadeUp 0.2s ease-out',
        }}
      >
        <Typography variant="body2">
          {count} report{count > 1 ? 's' : ''} selected
        </Typography>

        <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
          <Button
            variant="contained"
            size="small"
            startIcon={running ? <CircularProgress size={14} color="inherit" /> : <PlayCircleOutlineIcon />}
            onClick={handleRunSelected}
            disabled={running}
          >
            Run Selected
          </Button>

          <Button
            variant="outlined"
            color="error"
            size="small"
            startIcon={<BlockIcon />}
            onClick={handleDeactivateSelected}
          >
            Deactivate Selected
          </Button>

          <Button
            variant="text"
            size="small"
            startIcon={<ClearIcon />}
            onClick={onClear}
          >
            Clear
          </Button>
        </Box>
      </Box>
    </>
  )
}
