import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Typography,
} from '@mui/material';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import EventIcon from '@mui/icons-material/Event';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import type { Task } from '../types/task';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';

interface TaskCardProps {
  task: Task;
  onClick: (task: Task) => void;
}

const statusAccentColor: Record<Task['status'], string> = {
  'To Do': '#2196F3',
  'In Progress': '#FF9800',
  Done: '#4CAF50',
};

function isOverdue(task: Task): boolean {
  if (!task.due_date || task.status === 'Done') return false;
  return new Date(task.due_date) < new Date(new Date().toDateString());
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function TaskCard({ task, onClick }: TaskCardProps) {
  const overdue = isOverdue(task);
  const accentColor = statusAccentColor[task.status];

  const ariaLabel = [
    task.title,
    task.status,
    task.priority,
    overdue ? 'overdue' : '',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Card
      sx={{
        position: 'relative',
        borderLeft: `4px solid ${accentColor}`,
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: 6,
        },
      }}
    >
      <CardActionArea
        onClick={() => onClick(task)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onClick(task);
        }}
        aria-label={ariaLabel}
      >
        <CardContent>
          <Typography variant="subtitle1" component="h3" gutterBottom noWrap>
            {task.title}
          </Typography>

          <Box sx={{ display: 'flex', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            {task.assignee && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <PersonOutlineIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                <Typography variant="body2" color="text.secondary">
                  {task.assignee}
                </Typography>
              </Box>
            )}

            {task.due_date && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                {overdue ? (
                  <WarningAmberIcon sx={{ fontSize: 16, color: 'error.main' }} />
                ) : (
                  <EventIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                )}
                <Typography
                  variant="body2"
                  sx={{ color: overdue ? 'error.main' : 'text.secondary', fontWeight: overdue ? 700 : 400 }}
                >
                  {formatDate(task.due_date)}
                  {overdue && ' — OVERDUE'}
                </Typography>
              </Box>
            )}
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
