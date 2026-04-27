import { Box, Card, CardContent, Typography, useMediaQuery, useTheme } from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import type { ReactNode } from 'react';
import type { TaskSummary } from '../types/task';

interface SummaryCardsProps {
  summary: TaskSummary;
}

interface SummaryItem {
  label: string;
  value: number;
  color: string;
  bgTint: string;
  icon: ReactNode;
}

export default function SummaryCards({ summary }: SummaryCardsProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const items: SummaryItem[] = [
    {
      label: 'Total',
      value: summary.total,
      color: theme.palette.primary.main,
      bgTint: theme.palette.primary.light,
      icon: <AssignmentIcon />,
    },
    {
      label: 'To Do',
      value: summary.todo,
      color: theme.palette.info.main,
      bgTint: '#e3f2fd',
      icon: <RadioButtonUncheckedIcon />,
    },
    {
      label: 'In Progress',
      value: summary.inProgress,
      color: theme.palette.warning.main,
      bgTint: '#fff3e0',
      icon: <AutorenewIcon />,
    },
    {
      label: 'Done',
      value: summary.done,
      color: theme.palette.success.main,
      bgTint: '#e8f5e9',
      icon: <CheckCircleOutlineIcon />,
    },
    {
      label: 'Overdue',
      value: summary.overdue,
      color: theme.palette.error.main,
      bgTint: '#ffebee',
      icon: <WarningAmberIcon />,
    },
  ];

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : 'repeat(5, 1fr)',
        gap: 2,
        mb: 3,
      }}
    >
      {items.map((item) => (
        <Card key={item.label} sx={{ bgcolor: item.bgTint }}>
          <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
            <Box sx={{ color: item.color, display: 'flex' }}>{item.icon}</Box>
            <Box>
              <Typography variant="body2" color="text.secondary">
                {item.label}
              </Typography>
              <Typography variant="h5" sx={{ color: item.color }}>
                {item.value}
              </Typography>
            </Box>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}
