import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';
import type { TimeEntryLine } from '../../types';

type DayKey = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';

const DAYS: DayKey[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

interface GridTotalsProps {
  lines: TimeEntryLine[];
}

export function GridTotals({ lines }: GridTotalsProps) {
  const columnTotals = DAYS.map((day) =>
    lines.reduce((sum, line) => sum + (line[day] || 0), 0),
  );

  const grandTotal = columnTotals.reduce((sum, val) => sum + val, 0);
  const isOvertime = grandTotal >= 45;

  return (
    <TableRow sx={{ backgroundColor: 'background.paper' }}>
      {/* Task + Project placeholder cells */}
      <TableCell
        colSpan={2}
        sx={{ fontWeight: 700, borderTop: 2, borderColor: 'divider' }}
      >
        <Typography variant="body2" fontWeight={700}>
          Daily Totals
        </Typography>
      </TableCell>

      {columnTotals.map((total, idx) => (
        <TableCell
          key={DAYS[idx]}
          align="center"
          sx={{
            fontWeight: 700,
            borderTop: 2,
            borderColor: 'divider',
            color: total >= 12 ? 'error.main' : 'text.primary',
          }}
        >
          {total.toFixed(2)}
        </TableCell>
      ))}

      {/* Grand total */}
      <TableCell
        align="center"
        sx={{
          fontWeight: 700,
          borderTop: 2,
          borderColor: 'divider',
          color: isOvertime ? 'error.main' : 'primary.main',
          fontSize: '1rem',
        }}
      >
        <Typography
          component="span"
          fontWeight={700}
          color={isOvertime ? 'error.main' : 'primary.main'}
          fontSize="1rem"
        >
          {grandTotal.toFixed(2)}
        </Typography>
        {isOvertime && (
          <Typography
            component="span"
            variant="caption"
            color="error.main"
            sx={{ ml: 0.5 }}
            aria-label="Overtime warning: 45 or more hours"
          >
            (OT)
          </Typography>
        )}
      </TableCell>

      {/* Notes placeholder */}
      <TableCell sx={{ borderTop: 2, borderColor: 'divider' }} />

      {/* Allocated placeholder */}
      <TableCell sx={{ borderTop: 2, borderColor: 'divider' }} />

      {/* Remaining placeholder */}
      <TableCell sx={{ borderTop: 2, borderColor: 'divider' }} />

      {/* Actions placeholder */}
      <TableCell sx={{ borderTop: 2, borderColor: 'divider' }} />
    </TableRow>
  );
}
