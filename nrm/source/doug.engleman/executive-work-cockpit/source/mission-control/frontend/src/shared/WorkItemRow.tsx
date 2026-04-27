import TableRow from '@mui/material/TableRow'
import TableCell from '@mui/material/TableCell'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Stack from '@mui/material/Stack'
import Avatar from '@mui/material/Avatar'
import { format, parseISO } from 'date-fns'
import { StatusChip } from './StatusChip'
import { PriorityChip } from './PriorityChip'
import { RiskFlagChip } from './RiskFlagChip'
import type { WorkItemListDto } from '../types/WorkItem'
import type { AgingBand } from '../types/Enums'

const AGING_BORDER_COLOR: Record<AgingBand, string> = {
  Green:  '#43a047',
  Yellow: '#fdd835',
  Orange: '#fb8c00',
  Red:    '#e53935',
}

function getInitials(name: string | null): string {
  if (!name) return '?'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
}

interface WorkItemRowProps {
  item: WorkItemListDto
  onClick?: (item: WorkItemListDto) => void
  /** Optional extra cells appended after the Flags column */
  extraCells?: React.ReactNode
  showDueDate?: boolean
}

export function WorkItemRow({ item, onClick, extraCells, showDueDate }: WorkItemRowProps) {
  const borderColor = AGING_BORDER_COLOR[item.agingBand] ?? '#bdbdbd'

  return (
    <TableRow
      hover
      onClick={() => onClick?.(item)}
      sx={{
        cursor: onClick ? 'pointer' : 'default',
        borderLeft: `4px solid ${borderColor}`,
        '&:last-child td': { borderBottom: 0 },
      }}
    >
      {/* Title + source */}
      <TableCell sx={{ py: 1.25, pl: 2 }}>
        <Typography variant="body2" fontWeight={600} noWrap sx={{ maxWidth: 280 }}>
          {item.title}
        </Typography>
        {item.sourceOrigin && (
          <Typography variant="caption" color="text.secondary" noWrap>
            {item.sourceOrigin}
          </Typography>
        )}
      </TableCell>

      {/* Status */}
      <TableCell sx={{ py: 1.25 }}>
        <StatusChip status={item.status} />
      </TableCell>

      {/* Priority */}
      <TableCell sx={{ py: 1.25 }}>
        <PriorityChip priority={item.priority} />
      </TableCell>

      {/* Assignee */}
      <TableCell sx={{ py: 1.25 }}>
        {item.assigneeName ? (
          <Stack direction="row" alignItems="center" spacing={1}>
            <Avatar sx={{ width: 28, height: 28, fontSize: '0.7rem', bgcolor: '#02519B' }}>
              {getInitials(item.assigneeName)}
            </Avatar>
            <Typography variant="body2" noWrap sx={{ maxWidth: 120 }}>
              {item.assigneeName}
            </Typography>
          </Stack>
        ) : (
          <Typography variant="body2" color="text.disabled">
            —
          </Typography>
        )}
      </TableCell>

      {/* Age (lifecycle days) */}
      <TableCell sx={{ py: 1.25, textAlign: 'right' }}>
        <Typography variant="body2">{item.totalLifecycleDays}d</Typography>
      </TableCell>

      {/* Active time */}
      <TableCell sx={{ py: 1.25, textAlign: 'right' }}>
        <Typography variant="body2">{item.totalActiveTimeDays}d</Typography>
      </TableCell>

      {/* Days since last update */}
      <TableCell sx={{ py: 1.25, textAlign: 'right' }}>
        {item.daysSinceLastUpdate != null ? (
          <Typography variant="body2">{item.daysSinceLastUpdate}d</Typography>
        ) : (
          <Typography variant="body2" color="text.disabled">—</Typography>
        )}
      </TableCell>

      {/* Risk flags */}
      <TableCell sx={{ py: 1.25 }}>
        {item.riskFlags.length > 0 ? (
          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
            {item.riskFlags.map((flag) => (
              <RiskFlagChip key={flag} flag={flag} />
            ))}
          </Box>
        ) : (
          <Typography variant="body2" color="text.disabled">—</Typography>
        )}
      </TableCell>
      {showDueDate && (
        <TableCell sx={{ py: 1.25 }}>
          {item.dueDate && !['On Hold', 'Completed', 'Cancelled'].includes(item.status) ? (
            <Typography variant="body2">{format(parseISO(item.dueDate), 'MMM d, yyyy')}</Typography>
          ) : (
            <Typography variant="body2" color="text.disabled">—</Typography>
          )}
        </TableCell>
      )}
      {extraCells}
    </TableRow>
  )
}
