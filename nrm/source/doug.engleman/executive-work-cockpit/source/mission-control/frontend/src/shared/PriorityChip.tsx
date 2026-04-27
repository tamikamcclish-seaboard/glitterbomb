import Chip from '@mui/material/Chip'
import type { WorkItemPriority } from '../types/Enums'

const PRIORITY_CONFIG: Record<WorkItemPriority, { bg: string; color: string; border: string }> = {
  High:   { bg: '#fce4ec', color: '#b71c1c', border: '#e53935' },
  Medium: { bg: '#fff3e0', color: '#e65100', border: '#fb8c00' },
  Low:    { bg: '#f1f8e9', color: '#33691e', border: '#7cb342' },
}

interface PriorityChipProps {
  priority: WorkItemPriority
  size?: 'small' | 'medium'
}

export function PriorityChip({ priority, size = 'small' }: PriorityChipProps) {
  const cfg = PRIORITY_CONFIG[priority] ?? {
    bg: '#f5f5f5', color: '#616161', border: '#bdbdbd',
  }
  return (
    <Chip
      label={priority}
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
