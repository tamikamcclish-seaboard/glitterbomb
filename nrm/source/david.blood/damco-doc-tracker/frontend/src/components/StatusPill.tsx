import { Chip } from '@mui/material';
import type { DocumentStatus } from '../types/document';

const statusStyles: Record<DocumentStatus, { bg: string; color: string; dot: string }> = {
  'Received': { bg: '#E3F2FD', color: '#1565C0', dot: '#2196F3' },
  'Under Review': { bg: '#E8EAF6', color: '#283593', dot: '#3F51B5' },
  'Feedback Sent': { bg: '#FFF3E0', color: '#E65100', dot: '#FF9800' },
  'Response Received': { bg: '#E8F5E9', color: '#2E7D32', dot: '#4CAF50' },
  'Closed': { bg: '#F5F5F5', color: '#616161', dot: '#9E9E9E' },
};

interface StatusPillProps {
  status: DocumentStatus;
}

export default function StatusPill({ status }: StatusPillProps) {
  const style = statusStyles[status] ?? statusStyles['Received'];

  return (
    <Chip
      size="small"
      label={status}
      icon={
        <span
          aria-hidden="true"
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: style.dot,
            display: 'inline-block',
          }}
        />
      }
      sx={{
        bgcolor: style.bg,
        color: style.color,
        fontWeight: 700,
        fontSize: 12,
        '& .MuiChip-icon': { ml: '8px', mr: '-4px' },
      }}
    />
  );
}
