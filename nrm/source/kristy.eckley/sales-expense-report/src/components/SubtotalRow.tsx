import React from 'react';
import { TableRow, TableCell, Typography } from '@mui/material';
import { DailyAmounts, DAYS_OF_WEEK } from '../types/expenseReport';
import { sumDaily, usd } from '../utils/calculations';
import { PRIMARY } from '../theme/seaboardTheme';

interface SubtotalRowProps {
  label: string;
  combined: DailyAmounts;
  acctCode?: string;
}

const SubtotalRow: React.FC<SubtotalRowProps> = ({ label, combined, acctCode }) => (
  <TableRow sx={{ backgroundColor: 'rgba(2,81,155,0.05)' }}>
    <TableCell sx={{ py: 1 }}>
      <Typography variant="body2" sx={{ fontWeight: 700, color: PRIMARY }}>
        {label}
        {acctCode && (
          <Typography component="span" variant="body2" sx={{ color: 'text.secondary', ml: 0.5, fontSize: '11px' }}>
            ({acctCode})
          </Typography>
        )}
      </Typography>
    </TableCell>
    {DAYS_OF_WEEK.map((day) => (
      <TableCell key={day} align="center" sx={{ py: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: '"Lato", monospace' }}>
          {usd(combined[day])}
        </Typography>
      </TableCell>
    ))}
    <TableCell align="right" sx={{ py: 1 }}>
      <Typography variant="body2" sx={{ fontWeight: 800, color: PRIMARY, fontSize: '14px' }}>
        {usd(sumDaily(combined))}
      </Typography>
    </TableCell>
  </TableRow>
);

export default React.memo(SubtotalRow);
