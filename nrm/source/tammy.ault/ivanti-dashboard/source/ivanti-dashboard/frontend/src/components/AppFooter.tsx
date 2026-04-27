import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

interface AppFooterProps {
  lastRefresh: string | null;
}

function formatRefreshDate(iso: string | null): string {
  if (!iso) return 'Data not yet refreshed';
  const date = new Date(iso);
  return `Data refreshed: ${date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })}`;
}

function getDayOfWeek(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return date.toLocaleDateString('en-US', { weekday: 'long' });
}

export default function AppFooter({ lastRefresh }: AppFooterProps) {
  const dayOfWeek = getDayOfWeek(lastRefresh);

  return (
    <>
      <Divider />
      <Box
        component="footer"
        sx={{
          textAlign: 'center',
          py: 2,
          px: 3,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          {formatRefreshDate(lastRefresh)}
        </Typography>
        {dayOfWeek && (
          <Typography variant="body2" color="text.secondary">
            Snapshot for: {dayOfWeek}
          </Typography>
        )}
      </Box>
    </>
  );
}
