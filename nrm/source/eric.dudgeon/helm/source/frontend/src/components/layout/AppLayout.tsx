import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Box, Button } from '@mui/material';
import Sidebar from './Sidebar';
import Header from './Header';

const SIDEBAR_WIDTH = 260;
const SIDEBAR_COLLAPSED = 64;

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Button
        href="#main-content"
        sx={{
          position: 'absolute',
          left: '-9999px',
          '&:focus': { position: 'fixed', top: 8, left: 8, zIndex: 9999 },
        }}
      >
        Skip to main content
      </Button>
      <Sidebar open={sidebarOpen} width={sidebarOpen ? SIDEBAR_WIDTH : SIDEBAR_COLLAPSED} />
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        <Box
          id="main-content"
          component="main"
          sx={{
            flex: 1,
            p: 3,
            backgroundColor: 'background.default',
            overflow: 'auto',
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
