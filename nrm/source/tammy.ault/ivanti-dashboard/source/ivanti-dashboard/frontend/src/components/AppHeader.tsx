import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { useTheme } from '@mui/material/styles';
import RefreshButton from './RefreshButton';
import UserAvatar from './UserAvatar';

interface AppHeaderProps {
  lastRefresh: string | null;
  onRefresh: () => Promise<void>;
  isRefreshing: boolean;
  userName: string;
}

function formatRefreshTime(iso: string | null): string {
  if (!iso) return 'Not yet refreshed';
  const date = new Date(iso);
  return `Last refreshed: ${date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })}`;
}

export default function AppHeader({ lastRefresh, onRefresh, isRefreshing, userName }: AppHeaderProps) {
  const theme = useTheme();

  return (
    <AppBar
      component="header"
      position="static"
      elevation={0}
      sx={{
        background: `linear-gradient(135deg, ${theme.palette.headerGradientStart}, ${theme.palette.headerGradientEnd})`,
      }}
    >
      <Toolbar
        sx={{
          flexWrap: 'wrap',
          gap: 2,
          py: 1.5,
        }}
      >
        <Typography variant="h5" component="h1" sx={{ color: '#fff', fontWeight: 700, mr: 'auto' }}>
          Ivanti IT Leadership Dashboard
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)' }}>
            {formatRefreshTime(lastRefresh)}
          </Typography>
          <RefreshButton onRefresh={onRefresh} isRefreshing={isRefreshing} />
          <UserAvatar name={userName} />
        </Box>
      </Toolbar>
    </AppBar>
  );
}
