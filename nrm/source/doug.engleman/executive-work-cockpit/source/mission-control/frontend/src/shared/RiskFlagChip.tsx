import Chip from '@mui/material/Chip'
import type { RiskFlag } from '../types/Enums'

const FLAG_CONFIG: Record<RiskFlag, { label: string; bg: string; color: string; border: string }> = {
  Blocked:         { label: '⛔ Blocked',       bg: '#fce4ec', color: '#b71c1c', border: '#e53935' },
  DecayDelegation: { label: '⚠ Decay',          bg: '#fff3e0', color: '#e65100', border: '#fb8c00' },
  OverdueOnHold:   { label: '⏱ Overdue Hold',   bg: '#f3e5f5', color: '#6a1b9a', border: '#ab47bc' },
}

interface RiskFlagChipProps {
  flag: RiskFlag
}

export function RiskFlagChip({ flag }: RiskFlagChipProps) {
  const cfg = FLAG_CONFIG[flag]
  if (!cfg) return null
  return (
    <Chip
      label={cfg.label}
      size="small"
      sx={{
        bgcolor: cfg.bg,
        color: cfg.color,
        border: `1px solid ${cfg.border}`,
        fontWeight: 700,
        fontSize: '0.70rem',
        height: 20,
      }}
    />
  )
}
