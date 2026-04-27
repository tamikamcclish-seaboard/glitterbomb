import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';

interface RefreshButtonProps {
  onRefresh: () => Promise<void>;
  isRefreshing: boolean;
}

export default function RefreshButton({ onRefresh, isRefreshing }: RefreshButtonProps) {
  return (
    <Button
      variant="contained"
      size="small"
      disabled={isRefreshing}
      onClick={onRefresh}
      aria-label="Refresh dashboard data"
      sx={{
        bgcolor: 'primary.main',
        color: '#fff',
        textTransform: 'none',
        '&:hover': { bgcolor: 'secondary.main' },
      }}
    >
      {isRefreshing ? (
        <>
          <CircularProgress size={16} sx={{ color: '#fff', mr: 1 }} />
          Refreshing…
        </>
      ) : (
        'Refresh Now'
      )}
    </Button>
  );
}
