import Chip from '@mui/material/Chip';

interface StatusBadgeProps {
  status: string;
}

interface StatusColors {
  background: string;
  color: string;
}

const statusColorMap: Record<string, StatusColors> = {
  open: { background: '#FDE8E8', color: '#D32F2F' },
  active: { background: '#FDE8E8', color: '#D32F2F' },
  'in progress': { background: '#FFF3E0', color: '#E65100' },
  'under investigation': { background: '#FFF3E0', color: '#E65100' },
  resolved: { background: '#E8F5E9', color: '#2E7D32' },
  'root cause identified': { background: '#E8F5E9', color: '#2E7D32' },
  closed: { background: '#F0F0F0', color: '#757575' },
};

const defaultColors: StatusColors = { background: '#F0F0F0', color: '#757575' };

function getStatusColors(status: string): StatusColors {
  return statusColorMap[status.toLowerCase().trim()] ?? defaultColors;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const colors = getStatusColors(status);

  return (
    <Chip
      label={status}
      size="small"
      sx={{
        backgroundColor: colors.background,
        color: colors.color,
        fontWeight: 600,
        borderRadius: '16px',
      }}
    />
  );
}
