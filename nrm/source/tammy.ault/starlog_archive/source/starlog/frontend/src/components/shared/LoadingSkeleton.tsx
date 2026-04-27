import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import { type SxProps, type Theme } from '@mui/material/styles';

interface LoadingSkeletonProps {
  variant: 'card' | 'table' | 'chart';
  count?: number;
  sx?: SxProps<Theme>;
}

function CardSkeleton() {
  return (
    <Skeleton
      variant="rounded"
      width="100%"
      height={140}
      sx={{ borderRadius: 2 }}
    />
  );
}

function TableSkeleton({ count = 5 }: { count: number }) {
  return (
    <Box sx={{ width: '100%' }}>
      {/* Header row */}
      <Skeleton variant="rounded" width="100%" height={40} sx={{ borderRadius: 1, mb: 1 }} />
      {/* Data rows */}
      {Array.from({ length: count }, (_, i) => (
        <Skeleton
          key={i}
          variant="rounded"
          width="100%"
          height={36}
          sx={{ borderRadius: 1, mb: 0.75 }}
        />
      ))}
    </Box>
  );
}

function ChartSkeleton() {
  return (
    <Skeleton
      variant="rounded"
      width="100%"
      height={280}
      sx={{ borderRadius: 2 }}
    />
  );
}

export function LoadingSkeleton({ variant, count = 5, sx }: LoadingSkeletonProps) {
  return (
    <Box sx={sx}>
      {variant === 'card' && <CardSkeleton />}
      {variant === 'table' && <TableSkeleton count={count} />}
      {variant === 'chart' && <ChartSkeleton />}
    </Box>
  );
}
