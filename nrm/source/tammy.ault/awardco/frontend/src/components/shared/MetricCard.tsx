import { Card, CardContent, Typography, Box } from '@mui/material';
import type { ReactNode } from 'react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  color?: string;
}

export default function MetricCard({ title, value, subtitle, icon, color }: MetricCardProps) {
  return (
    <Card>
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {icon && (
          <Box sx={{ color: color ?? 'primary.main', display: 'flex', fontSize: 40 }}>
            {icon}
          </Box>
        )}
        <Box>
          <Typography variant="body2" color="text.secondary">{title}</Typography>
          <Typography variant="h2" sx={{ color: color ?? 'primary.main' }}>{value}</Typography>
          {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
        </Box>
      </CardContent>
    </Card>
  );
}
