import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Box, useMediaQuery, useTheme } from '@mui/material';
import AppHeader from './AppHeader';
import SideNav from './SideNav';
import CartPanel from './CartPanel';
import { SearchProvider } from '../hooks/useSearch';
import { CartProvider } from '../hooks/useCart';
import { ToastProvider } from '../hooks/useToast';
import { FarmSelectionProvider } from '../hooks/useFarmSelection';

export default function AppShell() {
  const theme = useTheme();
  const isSmall = useMediaQuery(theme.breakpoints.down('md'));
  const [sideNavOpen, setSideNavOpen] = useState(!isSmall);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    setSideNavOpen(!isSmall);
  }, [isSmall]);

  return (
    <ToastProvider>
      <FarmSelectionProvider>
      <CartProvider>
        <SearchProvider>
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
            <AppHeader
              onMenuToggle={() => setSideNavOpen(!sideNavOpen)}
              onCartToggle={() => setCartOpen(!cartOpen)}
            />
            <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
              <SideNav open={sideNavOpen} />
              <Box
                component="main"
                sx={{
                  flex: 1,
                  overflow: 'auto',
                  p: 3,
                  backgroundColor: '#f5f5f5',
                }}
              >
                <Outlet />
              </Box>
            </Box>
            <CartPanel open={cartOpen} onClose={() => setCartOpen(false)} />
          </Box>
        </SearchProvider>
      </CartProvider>
      </FarmSelectionProvider>
    </ToastProvider>
  );
}
