import { Chip, type ChipProps } from '@mui/material';

type Status = 'active' | 'inactive' | 'pending' | 'received';

const statusConfig: Record<Status, { label: string; color: ChipProps['color'] }> = {
  active: { label: 'Active', color: 'success' },
  inactive: { label: 'Inactive', color: 'default' },
  pending: { label: 'Pending', color: 'warning' },
  received: { label: 'Received', color: 'info' },
};

interface StatusChipProps {
  status: Status;
}

export default function StatusChip({ status }: StatusChipProps) {
  const config = statusConfig[status] ?? { label: status, color: 'default' as const };
  return <Chip label={config.label} color={config.color} size="small" />;
}
