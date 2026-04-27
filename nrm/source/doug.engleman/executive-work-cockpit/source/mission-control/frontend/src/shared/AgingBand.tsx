import Box from '@mui/material/Box'
import type { AgingBand as AgingBandType } from '../types/Enums'

const BAND_COLOR: Record<AgingBandType, string> = {
  Green:  '#43a047',
  Yellow: '#fdd835',
  Orange: '#fb8c00',
  Red:    '#e53935',
}

interface AgingBandBarProps {
  band: AgingBandType
  /** Height in px of the indicator bar. Defaults to 4 */
  height?: number
}

/** Colored left-border or top-bar strip that communicates aging risk */
export function AgingBandBar({ band, height = 4 }: AgingBandBarProps) {
  return (
    <Box
      aria-label={`Aging band: ${band}`}
      sx={{
        height,
        bgcolor: BAND_COLOR[band] ?? '#bdbdbd',
        borderRadius: 1,
        width: '100%',
      }}
    />
  )
}

/** Left-border variant for table rows */
export function AgingBandBorder({ band }: { band: AgingBandType }) {
  return (
    <Box
      aria-label={`Aging band: ${band}`}
      sx={{
        width: 4,
        alignSelf: 'stretch',
        bgcolor: BAND_COLOR[band] ?? '#bdbdbd',
        flexShrink: 0,
      }}
    />
  )
}
