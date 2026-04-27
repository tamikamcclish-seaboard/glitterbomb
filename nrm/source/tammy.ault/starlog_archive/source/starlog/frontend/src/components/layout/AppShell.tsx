import { useState } from 'react';
import Box from '@mui/material/Box';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import Drawer from '@mui/material/Drawer';
import { Outlet } from 'react-router-dom';
import { GradientHeader } from './GradientHeader';
import { SidebarNav, SIDEBAR_WIDTH } from './SidebarNav';

const HEADER_HEIGHT = 60;

export function AppShell() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isTablet = useMediaQuery(theme.breakpoints.between('md', 'lg'));

  // On tablet, default to collapsed; on desktop, default to expanded
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const collapsed = isMobile ? false : (isTablet ? !sidebarOpen : !sidebarOpen);

  const handleToggleSidebar = () => {
    if (isMobile) {
      setMobileDrawerOpen((prev: boolean) => !prev);
    } else {
      setSidebarOpen((prev: boolean) => !prev);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      {/* Skip to content link — visible only on focus for keyboard users */}
      <Box
        component="a"
        href="#main-content"
        sx={{
          position: 'absolute',
          left: '-9999px',
          top: 'auto',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
          zIndex: 9999,
          '&:focus': {
            position: 'fixed',
            top: 8,
            left: 8,
            width: 'auto',
            height: 'auto',
            overflow: 'visible',
            bgcolor: 'primary.main',
            color: '#fff',
            px: 2,
            py: 1,
            borderRadius: 1,
            fontSize: 14,
            fontWeight: 700,
            textDecoration: 'none',
            boxShadow: 3,
          },
        }}
      >
        Skip to main content
      </Box>

      {/* Header */}
      <GradientHeader onToggleSidebar={handleToggleSidebar} />

      {/* Body: sidebar + content */}
      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden', mt: `${HEADER_HEIGHT}px` }}>
        {/* Mobile: temporary drawer */}
        {isMobile ? (
          <Drawer
            variant="temporary"
            open={mobileDrawerOpen}
            onClose={() => setMobileDrawerOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{
              '& .MuiDrawer-paper': {
                width: SIDEBAR_WIDTH,
                mt: `${HEADER_HEIGHT}px`,
                height: `calc(100vh - ${HEADER_HEIGHT}px)`,
              },
            }}
          >
            <SidebarNav collapsed={false} />
          </Drawer>
        ) : (
          /* Desktop / tablet: persistent sidebar */
          <SidebarNav collapsed={collapsed} />
        )}

        {/* Content area */}
        <Box
          component="main"
          id="main-content"
          role="main"
          tabIndex={-1}
          sx={{
            flex: 1,
            overflowY: 'auto',
            p: { xs: '20px 16px', sm: '28px 32px' },
            bgcolor: 'background.default',
            '&:focus': { outline: 'none' },
            /* Custom scrollbar per design system */
            '&::-webkit-scrollbar': { width: 6 },
            '&::-webkit-scrollbar-track': { background: 'transparent' },
            '&::-webkit-scrollbar-thumb': {
              background: 'rgba(2, 81, 155, 0.3)',
              borderRadius: '3px',
              '&:hover': { background: 'rgba(2, 81, 155, 0.5)' },
            },
            /* Smooth content shift on sidebar toggle */
            transition: 'margin 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
