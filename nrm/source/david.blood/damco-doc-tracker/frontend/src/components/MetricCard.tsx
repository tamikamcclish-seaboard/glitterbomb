import type { ReactNode } from 'react';
import { Paper, Box, Typography } from '@mui/material';

interface MetricCardProps {
  icon: ReactNode;
  label: string;
  value: string | number;
  subLabel?: string;
}

export default function MetricCard({ icon, label, value, subLabel }: MetricCardProps) {
  return (
    <Paper
      sx={{
        p: 2.5,
        bgcolor: '#F3F9FF',
        border: '1px solid #E3E3E3',
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        flex: 1,
        minWidth: 200,
      }}
    >
      <Box sx={{ color: 'primary.main', display: 'flex' }}>{icon}</Box>
      <Box>
        <Typography variant="h4" component="div" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
          {value}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        {subLabel && (
          <Typography variant="caption" color="text.secondary">
            {subLabel}
          </Typography>
        )}
      </Box>
    </Paper>
  );
}
