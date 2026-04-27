import React from 'react';
import { TableRow, TableCell, Typography, SvgIconProps } from '@mui/material';
import { PRIMARY } from '../theme/seaboardTheme';

interface SectionHeaderRowProps {
  label: string;
  icon: React.ReactElement<SvgIconProps>;
  colSpan?: number;
}

const SectionHeaderRow: React.FC<SectionHeaderRowProps> = ({ label, icon, colSpan = 9 }) => (
  <TableRow>
    <TableCell
      colSpan={colSpan}
      sx={{
        py: 1.2,
        borderBottom: `2px solid ${PRIMARY}`,
        background: 'linear-gradient(90deg, rgba(2,81,155,0.08) 0%, rgba(2,81,155,0.02) 100%)',
      }}
    >
      <Typography
        variant="subtitle1"
        sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
      >
        {React.cloneElement(icon, { sx: { fontSize: 18, color: PRIMARY } })}
        {label}
      </Typography>
    </TableCell>
  </TableRow>
);

export default React.memo(SectionHeaderRow);
