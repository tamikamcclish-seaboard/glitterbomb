import React, { useCallback } from 'react';
import {
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  IconButton,
  Box,
  Chip,
  alpha,
} from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import {
  MealEntertainmentLine,
  emptyMealEntertainmentLine,
} from '../types/expenseReport';
import { usd, num } from '../utils/calculations';
import { PRIMARY, ACCENT } from '../theme/seaboardTheme';

interface MealsEntertainmentDetailProps {
  lines: MealEntertainmentLine[];
  onChange: (lines: MealEntertainmentLine[]) => void;
  foodEntertainmentTotal: number;
}

const MealsEntertainmentDetail: React.FC<MealsEntertainmentDetailProps> = ({
  lines,
  onChange,
  foodEntertainmentTotal,
}) => {
  const detailTotal = lines.reduce((s, l) => s + l.amount, 0);
  const diff = Math.round((foodEntertainmentTotal - detailTotal) * 100) / 100;

  const updateLine = useCallback(
    (idx: number, patch: Partial<MealEntertainmentLine>) => {
      const updated = lines.map((l, i) => (i === idx ? { ...l, ...patch } : l));
      onChange(updated);
    },
    [lines, onChange],
  );

  const addLine = useCallback(() => {
    onChange([...lines, emptyMealEntertainmentLine()]);
  }, [lines, onChange]);

  const removeLine = useCallback(
    (idx: number) => {
      if (lines.length <= 1) return;
      onChange(lines.filter((_, i) => i !== idx));
    },
    [lines, onChange],
  );

  return (
    <Paper elevation={2} sx={{ p: 3, mb: 3, borderTop: `4px solid ${ACCENT}` }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h6">
          Meals &amp; Entertainment Detail
        </Typography>
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
          <Chip
            label={`Detail Total: ${usd(detailTotal)}`}
            sx={{ fontWeight: 700, backgroundColor: alpha(PRIMARY, 0.1), color: PRIMARY }}
          />
          {diff !== 0 && (
            <Chip
              label={`Difference: ${usd(diff)}`}
              color="error"
              variant="outlined"
              sx={{ fontWeight: 700 }}
            />
          )}
        </Box>
      </Box>

      <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
        Complete for all Meals &amp; Entertainment charges. Total must agree with Meals &amp; Entertainment
        totals on page 1.
      </Typography>

      <TableContainer>
        <Table size="small" aria-label="Meals and entertainment detail">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 40 }}>#</TableCell>
              <TableCell sx={{ minWidth: 130 }}>Date</TableCell>
              <TableCell sx={{ minWidth: 150 }}>Establishment</TableCell>
              <TableCell sx={{ minWidth: 200 }}>Item &amp; Business Purpose</TableCell>
              <TableCell sx={{ minWidth: 200 }}>Persons Entertained / Relationship</TableCell>
              <TableCell align="right" sx={{ minWidth: 100 }}>Amount</TableCell>
              <TableCell sx={{ width: 48 }} />
            </TableRow>
          </TableHead>
          <TableBody>
            {lines.map((line, idx) => (
              <TableRow
                key={idx}
                sx={{
                  '&:hover': { backgroundColor: 'rgba(240,104,46,0.04)' },
                  transition: 'background-color 0.15s ease',
                }}
              >
                <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  {idx + 1}
                </TableCell>
                <TableCell sx={{ px: 0.5, py: 0.75 }}>
                  <TextField
                    type="date"
                    size="small"
                    value={line.day}
                    onChange={(e) => updateLine(idx, { day: e.target.value })}
                    slotProps={{ inputLabel: { shrink: true } }}
                    inputProps={{ 'aria-label': `Line ${idx + 1} date` }}
                    sx={{ width: 140, '& .MuiOutlinedInput-root': { borderRadius: '6px' } }}
                  />
                </TableCell>
                <TableCell sx={{ px: 0.5, py: 0.75 }}>
                  <TextField
                    size="small"
                    placeholder="Restaurant / Venue"
                    value={line.establishment}
                    onChange={(e) => updateLine(idx, { establishment: e.target.value })}
                    fullWidth
                    inputProps={{ 'aria-label': `Line ${idx + 1} establishment` }}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '6px' } }}
                  />
                </TableCell>
                <TableCell sx={{ px: 0.5, py: 0.75 }}>
                  <TextField
                    size="small"
                    placeholder="Item & purpose"
                    value={line.itemAndPurpose}
                    onChange={(e) => updateLine(idx, { itemAndPurpose: e.target.value })}
                    fullWidth
                    inputProps={{ 'aria-label': `Line ${idx + 1} purpose` }}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '6px' } }}
                  />
                </TableCell>
                <TableCell sx={{ px: 0.5, py: 0.75 }}>
                  <TextField
                    size="small"
                    placeholder="Names / relationship"
                    value={line.personsEntertainedRelationship}
                    onChange={(e) => updateLine(idx, { personsEntertainedRelationship: e.target.value })}
                    fullWidth
                    inputProps={{ 'aria-label': `Line ${idx + 1} persons entertained` }}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '6px' } }}
                  />
                </TableCell>
                <TableCell align="right" sx={{ px: 0.5, py: 0.75 }}>
                  <TextField
                    type="number"
                    size="small"
                    value={line.amount || ''}
                    onChange={(e) => updateLine(idx, { amount: num(e.target.value) })}
                    inputProps={{
                      min: 0,
                      step: 0.01,
                      'aria-label': `Line ${idx + 1} amount`,
                      style: { textAlign: 'right', fontSize: '13px', padding: '6px 8px' },
                    }}
                    sx={{ width: 100, '& .MuiOutlinedInput-root': { borderRadius: '6px' } }}
                  />
                </TableCell>
                <TableCell sx={{ px: 0, py: 0.75 }}>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => removeLine(idx)}
                    disabled={lines.length <= 1}
                    aria-label={`Remove line ${idx + 1}`}
                  >
                    <RemoveCircleOutlineIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Box sx={{ mt: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <IconButton color="primary" onClick={addLine} aria-label="Add detail line">
          <AddCircleOutlineIcon />
          <Typography variant="body2" sx={{ ml: 0.5, fontWeight: 600 }}>
            Add Line
          </Typography>
        </IconButton>
        <Typography variant="body2" sx={{ fontWeight: 700, color: PRIMARY }}>
          Total Meals &amp; Entertainment (must agree to page 1): {usd(detailTotal)}
        </Typography>
      </Box>
    </Paper>
  );
};

export default React.memo(MealsEntertainmentDetail);
