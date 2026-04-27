import type { ProcessingStatus } from '../types';

interface StatusBadgeProps {
  status: ProcessingStatus | string;
}

const styles: Record<string, string> = {
  Success:       'bg-green-100 text-green-800',
  Failed:        'bg-red-100 text-red-800',
  Duplicate:     'bg-gray-100 text-gray-600',
  DeadLettered:  'bg-orange-100 text-orange-800',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${styles[status] ?? 'bg-gray-100 text-gray-600'}`}>
      {status}
    </span>
  );
}
