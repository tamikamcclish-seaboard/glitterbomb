import { Box, Toolbar, CircularProgress, Typography } from '@mui/material';
import { Outlet } from 'react-router-dom';
import GradientHeader from './GradientHeader';
import SidebarNav, { DRAWER_WIDTH } from './SidebarNav';
import { useAuth } from '../../auth/AuthContext';

export default function AppShell() {
  const { loading, error } = useAuth();

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: 2 }}>
        <Typography color="error" variant="h3">Authentication Error</Typography>
        <Typography color="text.secondary">{error}</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex' }}>
      <GradientHeader />
      <SidebarNav />
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          ml: `${DRAWER_WIDTH}px`,
          mt: '64px',
          minHeight: 'calc(100vh - 64px)',
          bgcolor: 'background.default',
        }}
      >
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
