// src/components/PrecisionSelector.tsx
// Radio-button group for selecting decimal precision.
// Calls setPrecision from PrecisionContext on change.

import { ToggleButton, ToggleButtonGroup, Typography, Box } from '@mui/material';
import { usePrecision } from '../context/PrecisionContext';
import type { Precision } from '../types';
import { precisionHint } from '../utils/conversionEngine';

interface Props {
  showHint?: boolean;
}

export default function PrecisionSelector({ showHint = true }: Props) {
  const { precision, setPrecision } = usePrecision();

  const handleChange = (_: React.MouseEvent<HTMLElement>, value: string | null) => {
    if (!value) return;
    const p: Precision = value === '4' ? 4 : value === '6' ? 6 : 'full';
    setPrecision(p);
  };

  const value = precision === 'full' ? 'full' : String(precision);

  return (
    <Box>
      <ToggleButtonGroup
        value={value}
        exclusive
        onChange={handleChange}
        aria-label="Decimal precision selection"
        size="small"
      >
        <ToggleButton value="4" aria-label="4 decimal places">
          4 Decimal Places
        </ToggleButton>
        <ToggleButton value="6" aria-label="6 decimal places">
          6 Decimal Places
        </ToggleButton>
        <ToggleButton value="full" aria-label="Full precision">
          Full Precision
        </ToggleButton>
      </ToggleButtonGroup>
      {showHint && (
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
          {precisionHint(precision)}
        </Typography>
      )}
    </Box>
  );
}
