import React from 'react';
import { TableRow, TableCell, TextField, Typography } from '@mui/material';
import { DailyAmounts, DAYS_OF_WEEK, DayOfWeek } from '../types/expenseReport';
import { sumDaily, usd, num } from '../utils/calculations';
import { ACCENT } from '../theme/seaboardTheme';

interface DailyAmountRowProps {
  label: string;
  amounts: DailyAmounts;
  onChange: (day: DayOfWeek, value: number) => void;
  isMileage?: boolean;
  mileageRate?: number;
  acctCode?: string;
}

const DailyAmountRow: React.FC<DailyAmountRowProps> = ({
  label,
  amounts,
  onChange,
  isMileage = false,
  mileageRate,
  acctCode,
}) => {
  const total = isMileage && mileageRate
    ? Math.round(sumDaily(amounts) * mileageRate * 100) / 100
    : sumDaily(amounts);

  return (
    <TableRow
      sx={{
        '&:hover': { backgroundColor: 'rgba(2,81,155,0.03)' },
        transition: 'background-color 0.15s ease',
      }}
    >
      <TableCell sx={{ minWidth: 220, py: 0.75 }}>
        <Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.4 }}>
          {label}
          {acctCode && (
            <Typography component="span" variant="body2" sx={{ color: 'text.secondary', ml: 0.5, fontSize: '11px' }}>
              ({acctCode})
            </Typography>
          )}
        </Typography>
        {isMileage && mileageRate && (
          <Typography variant="body2" sx={{ fontSize: '11px', color: 'text.secondary' }}>
            ${mileageRate}/mile eff. 01‑01‑2026
          </Typography>
        )}
      </TableCell>
      {DAYS_OF_WEEK.map((day) => (
        <TableCell key={day} align="center" sx={{ px: 0.5, py: 0.75 }}>
          <TextField
            type="number"
            size="small"
            value={amounts[day] || ''}
            onChange={(e) => onChange(day, num(e.target.value))}
            inputProps={{
              min: 0,
              step: isMileage ? 1 : 0.01,
              'aria-label': `${label} ${day}`,
              style: { textAlign: 'right', fontSize: '13px', padding: '6px 8px' },
            }}
            sx={{ width: 80, '& .MuiOutlinedInput-root': { borderRadius: '6px' } }}
          />
        </TableCell>
      ))}
      <TableCell align="right" sx={{ py: 0.75, fontWeight: 700, minWidth: 90 }}>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 700,
            color: total > 0 ? ACCENT : 'text.secondary',
            fontFamily: '"Lato", monospace',
          }}
        >
          {isMileage ? sumDaily(amounts).toLocaleString() + ' mi' : usd(total)}
        </Typography>
      </TableCell>
    </TableRow>
  );
};

export default React.memo(DailyAmountRow);
