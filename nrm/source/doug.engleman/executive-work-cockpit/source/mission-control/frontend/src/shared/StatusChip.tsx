import Chip from '@mui/material/Chip'
import type { WorkItemStatus } from '../types/Enums'

const STATUS_CONFIG: Record<
  WorkItemStatus,
  { label: string; bg: string; color: string; border: string }
> = {
  New:       { label: 'New',       bg: '#e8f4fd', color: '#0277bd', border: '#0288d1' },
  Active:    { label: 'Active',    bg: '#e8f5e9', color: '#2e7d32', border: '#43a047' },
  Delegated: { label: 'Delegated', bg: '#fff8e1', color: '#f57f17', border: '#fbc02d' },
  Blocked:   { label: 'Blocked',   bg: '#fce4ec', color: '#c62828', border: '#ef5350' },
  'On Hold': { label: 'On Hold',   bg: '#f3e5f5', color: '#6a1b9a', border: '#ab47bc' },
  Waiting:   { label: 'Waiting',   bg: '#e0f7fa', color: '#00695c', border: '#26a69a' },
  Completed: { label: 'Completed', bg: '#f1f8e9', color: '#558b2f', border: '#8bc34a' },
  Cancelled: { label: 'Cancelled', bg: '#f5f5f5', color: '#757575', border: '#bdbdbd' },
}

interface StatusChipProps {
  status: WorkItemStatus
  size?: 'small' | 'medium'
}

export function StatusChip({ status, size = 'small' }: StatusChipProps) {
  const cfg = STATUS_CONFIG[status] ?? {
    label: status, bg: '#f5f5f5', color: '#616161', border: '#bdbdbd',
  }
  return (
    <Chip
      label={cfg.label}
      size={size}
      sx={{
        bgcolor: cfg.bg,
        color: cfg.color,
        border: `1px solid ${cfg.border}`,
        fontWeight: 600,
        fontSize: '0.72rem',
        height: size === 'small' ? 22 : 28,
      }}
    />
  )
}
