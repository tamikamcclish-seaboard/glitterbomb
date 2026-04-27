import { Chip } from '@mui/material';
import type { Task } from '../types/task';

interface PriorityBadgeProps {
  priority: Task['priority'];
}

const priorityStyles: Record<Task['priority'], { bgcolor: string; color: string }> = {
  High: { bgcolor: '#ffebee', color: '#c62828' },
  Medium: { bgcolor: '#fff3e0', color: '#e65100' },
  Low: { bgcolor: '#f5f5f5', color: '#757575' },
};

export default function PriorityBadge({ priority }: PriorityBadgeProps) {
  const style = priorityStyles[priority];

  return (
    <Chip
      label={priority}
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
