import Chip from '@mui/material/Chip';
import { type SxProps, type Theme } from '@mui/material/styles';
import type { TimeEntryStatus } from '../../types';

type StatusValue = TimeEntryStatus | 'Rejected' | 'Inactive' | (string & {});

interface StatusChipProps {
  status: StatusValue;
  size?: 'small' | 'medium';
  sx?: SxProps<Theme>;
}

interface StatusStyle {
  backgroundColor: string;
  color: string;
  borderColor: string;
}

const statusStyles: Record<string, StatusStyle> = {
  Draft: {
    backgroundColor: 'rgba(33, 150, 243, 0.12)',
    color: '#1565C0',
    borderColor: '#2196F3',
  },
  Submitted: {
    backgroundColor: 'rgba(255, 152, 0, 0.12)',
    color: '#E65100',
    borderColor: '#FF9800',
  },
  Approved: {
    backgroundColor: 'rgba(76, 175, 80, 0.12)',
    color: '#2E7D32',
    borderColor: '#4CAF50',
  },
  Rejected: {
    backgroundColor: 'rgba(244, 67, 54, 0.12)',
    color: '#C62828',
    borderColor: '#F44336',
  },
  Inactive: {
    backgroundColor: 'rgba(158, 158, 158, 0.12)',
    color: '#616161',
    borderColor: '#9E9E9E',
  },
};

const defaultStyle: StatusStyle = {
  backgroundColor: 'rgba(158, 158, 158, 0.12)',
  color: '#616161',
  borderColor: '#9E9E9E',
};

export function StatusChip({ status, size = 'small', sx }: StatusChipProps) {
  const style = statusStyles[status] ?? defaultStyle;

  return (
    <Chip
      label={status}
      size={size}
      aria-label={`Status: ${status}`}
      sx={{
        fontWeight: 700,
        borderRadius: '16px',
        border: '1px solid',
        borderColor: style.borderColor,
        backgroundColor: style.backgroundColor,
        color: style.color,
        boxShadow: '0px 1px 3px rgba(0,0,0,0.04)',
        ...sx,
      }}
    />
  );
}
