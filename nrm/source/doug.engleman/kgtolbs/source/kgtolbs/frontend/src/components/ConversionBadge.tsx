// src/components/ConversionBadge.tsx
// Small chip showing the currently active precision setting.

import { Chip } from '@mui/material';
import TuneIcon from '@mui/icons-material/Tune';
import { usePrecision } from '../context/PrecisionContext';
import { precisionLabel } from '../utils/conversionEngine';

export default function ConversionBadge() {
  const { precision } = usePrecision();
  return (
    <Chip
      icon={<TuneIcon />}
      label={precisionLabel(precision)}
      size="small"
      color="primary"
      variant="outlined"
    />
  );
}
