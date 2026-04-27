import { Chip } from '@mui/material';
import type { Task } from '../types/task';

interface StatusBadgeProps {
  status: Task['status'];
}

const statusStyles: Record<Task['status'], { bgcolor: string; color: string }> = {
  'To Do': { bgcolor: '#e3f2fd', color: '#1565c0' },
  'In Progress': { bgcolor: '#fff3e0', color: '#e65100' },
  Done: { bgcolor: '#e8f5e9', color: '#2e7d32' },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const style = statusStyles[status];

  return (
    <Chip
      label={status}
      size="small"
      sx={{
        bgcolor: style.bgcolor,
        color: style.color,
        fontWeight: 700,
        fontSize: '0.75rem',
        borderRadius: '16px',
      }}
    />
  );
}
