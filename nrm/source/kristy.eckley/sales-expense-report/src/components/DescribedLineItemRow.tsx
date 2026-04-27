import React from 'react';
import { TableRow, TableCell, TextField, Typography } from '@mui/material';
import { DescribedLineItem, DAYS_OF_WEEK, DayOfWeek } from '../types/expenseReport';
import { sumDaily, usd, num } from '../utils/calculations';
import { ACCENT } from '../theme/seaboardTheme';

interface DescribedLineItemRowProps {
  index: number;
  item: DescribedLineItem;
  onDescriptionChange: (value: string) => void;
  onAmountChange: (day: DayOfWeek, value: number) => void;
}

const DescribedLineItemRow: React.FC<DescribedLineItemRowProps> = ({
  index,
  item,
  onDescriptionChange,
  onAmountChange,
}) => {
  const total = sumDaily(item.amounts);

  return (
    <TableRow sx={{ '&:hover': { backgroundColor: 'rgba(2,81,155,0.03)' } }}>
      <TableCell sx={{ py: 0.75, verticalAlign: 'top' }}>
        <Typography variant="body2" sx={{ fontWeight: 500, mb: 0.5 }}>
          {index + 1})
        </Typography>
        <TextField
          size="small"
          placeholder="Description…"
          value={item.description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          fullWidth
          inputProps={{ 'aria-label': `Line ${index + 1} description` }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: '6px' } }}
        />
      </TableCell>
      {DAYS_OF_WEEK.map((day) => (
        <TableCell key={day} align="center" sx={{ px: 0.5, py: 0.75 }}>
          <TextField
            type="number"
            size="small"
            value={item.amounts[day] || ''}
            onChange={(e) => onAmountChange(day, num(e.target.value))}
            inputProps={{
              min: 0,
              step: 0.01,
              'aria-label': `Line ${index + 1} ${day}`,
              style: { textAlign: 'right', fontSize: '13px', padding: '6px 8px' },
            }}
            sx={{ width: 80, '& .MuiOutlinedInput-root': { borderRadius: '6px' } }}
          />
        </TableCell>
      ))}
      <TableCell align="right" sx={{ py: 0.75 }}>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 700,
            color: total > 0 ? ACCENT : 'text.secondary',
            fontFamily: '"Lato", monospace',
          }}
        >
          {usd(total)}
        </Typography>
      </TableCell>
    </TableRow>
  );
};

export default React.memo(DescribedLineItemRow);
