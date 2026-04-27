import { Chip, type ChipProps } from '@mui/material';

const statusColors: Record<string, ChipProps['color']> = {
  // Delivery / Event
  Pending: 'warning',
  Sent: 'success',
  Queued: 'info',
  Printed: 'primary',
  Distributed: 'success',
  // Reward
  Selected: 'info',
  Finalized: 'success',
  ExportedToPayroll: 'success',
  // Export
  InProgress: 'warning',
  Completed: 'success',
  Failed: 'error',
  // Card
  Generated: 'info',
  // Integration
  Started: 'warning',
  NeverRun: 'default',
};

export default function StatusChip({ status }: { status: string }) {
  return (
    <Chip
      label={status.replace(/([A-Z])/g, ' $1').trim()}
      color={statusColors[status] ?? 'default'}
      size="small"
      variant="outlined"
    />
  );
}
