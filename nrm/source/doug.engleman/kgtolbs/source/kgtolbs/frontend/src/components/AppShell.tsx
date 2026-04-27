// src/components/AppShell.tsx
// Main app layout: fixed header + collapsible sidebar + content outlet.
// Sidebar navigation highlights the active route.

import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  AppBar, Box, Drawer, IconButton, List, ListItem, ListItemButton,
  ListItemIcon, ListItemText, Toolbar, Typography, Divider, Chip, Badge,
  useMediaQuery,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import EditNoteIcon from '@mui/icons-material/EditNote';
import SettingsIcon from '@mui/icons-material/Settings';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import TuneIcon from '@mui/icons-material/Tune';
import { usePrecision } from '../context/PrecisionContext';
import { useDraftOrders } from '../context/OrdersContext';
import { precisionLabel } from '../utils/conversionEngine';

const DRAWER_WIDTH = 220;

const STATIC_NAV_ITEMS = [
  { label: 'Dashboard',     path: '/',         icon: <DashboardIcon />,       section: 'Main' },
  { label: 'New Order',     path: '/order',    icon: <AddShoppingCartIcon />, section: 'Main' },
  { label: 'Order Review',  path: '/review',   icon: <ReceiptLongIcon />,     section: 'Main' },
  { label: 'Draft Orders',  path: '/drafts',   icon: <EditNoteIcon />,        section: 'Main', isDrafts: true },
  { label: 'Settings',      path: '/settings', icon: <SettingsIcon />,        section: 'Config' },
];

const SECTIONS = ['Main', 'Config'];

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { precision } = usePrecision();
  const navigate = useNavigate();
  const isMobile = useMediaQuery('(max-width:768px)');
  const drafts = useDraftOrders();

  const NAV_ITEMS = STATIC_NAV_ITEMS.map(item =>
    item.isDrafts ? { ...item, badge: drafts.length } : item
  );

  const drawer = (
    <Box sx={{ pt: 1 }}>
      {SECTIONS.map(section => (
        <Box key={section}>
          <Typography
            variant="caption"
            sx={{ display: 'block', px: 2, py: 0.5, color: 'text.disabled', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, fontSize: 10 }}
          >
            {section}
          </Typography>
          <List dense disablePadding>
            {NAV_ITEMS.filter(i => i.section === section).map(item => (
              <ListItem key={item.path} disablePadding sx={{ px: 1 }}>
                <ListItemButton
                  component={NavLink}
                  to={item.path}
                  end={item.path === '/'}
                  onClick={() => isMobile && setMobileOpen(false)}
                  sx={{
                    borderRadius: 1.5,
                    mb: 0.25,
                    '&.active': {
                      bgcolor: 'primary.50',
                      color: 'primary.main',
                      fontWeight: 700,
                      '& .MuiListItemIcon-root': { color: 'primary.main' },
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    {'badge' in item && item.badge ? (
                      <Badge badgeContent={item.badge} color="warning" max={99}>
                        {item.icon}
                      </Badge>
                    ) : item.icon}
                  </ListItemIcon>
                  <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 14, fontWeight: 'inherit' }} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
          {section !== 'Config' && <Divider sx={{ my: 1, mx: 2 }} />}
        </Box>
      ))}
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      {/* ─── HEADER ─── */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          zIndex: theme => theme.zIndex.drawer + 1,
          background: 'linear-gradient(135deg, #013d75 0%, #02519B 60%, #0568c4 100%)',
          boxShadow: '0 2px 12px rgba(2,81,155,.35)',
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={() => setMobileOpen(!mobileOpen)}
            sx={{ mr: 1, display: { sm: 'none' } }}
            aria-label="Open navigation menu"
          >
            <MenuIcon />
          </IconButton>

          {/* Logo box */}
          <Box sx={{
            width: 36, height: 36, bgcolor: '#F0682E', borderRadius: 2,
            display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 1.5,
          }}>
            <SwapHorizIcon sx={{ color: 'white', fontSize: 20 }} />
          </Box>

          <Box>
            <Typography variant="subtitle1" fontWeight={700} lineHeight={1.1}>
              KG → LBS Order Management
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,.65)', display: { xs: 'none', sm: 'block' } }}>
              Seaboard Foods — Pork Division
            </Typography>
          </Box>

          <Box sx={{ flex: 1 }} />

          {/* Precision badge */}
          <Chip
            icon={<TuneIcon sx={{ fontSize: '16px !important', color: '#F0682E !important' }} />}
            label={precisionLabel(precision)}
            onClick={() => navigate('/settings')}
            sx={{
              bgcolor: 'rgba(255,255,255,.15)',
              color: 'white',
              border: '1px solid rgba(255,255,255,.25)',
              cursor: 'pointer',
              '&:hover': { bgcolor: 'rgba(255,255,255,.25)' },
              '& .MuiChip-label': { fontSize: 13 },
            }}
          />
        </Toolbar>
      </AppBar>

      {/* ─── SIDEBAR ─── */}
      {/* Mobile drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: 'block', sm: 'none' }, '& .MuiDrawer-paper': { width: DRAWER_WIDTH, mt: '64px' } }}
      >
        {drawer}
      </Drawer>

      {/* Desktop persistent drawer */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', sm: 'block' },
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            mt: '64px',
            borderRight: '1px solid',
            borderColor: 'divider',
            boxShadow: '2px 0 8px rgba(0,0,0,.04)',
          },
        }}
        open
      >
        {drawer}
      </Drawer>

      {/* ─── MAIN CONTENT ─── */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 4 },
          mt: '64px',
          minHeight: 'calc(100vh - 64px)',
          bgcolor: 'grey.50',
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
}
