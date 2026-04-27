import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Avatar,
  Box,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Button,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import HistoryIcon from '@mui/icons-material/History';
import PeopleIcon from '@mui/icons-material/People';
import LogoutIcon from '@mui/icons-material/Logout';
import { useCurrentUser } from '../auth/UserProvider';
import { logout } from '../auth/swaAuth';

const DRAWER_WIDTH = 240;
const COLLAPSED_WIDTH = 64;

const NAV_ITEMS = [
  { label: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
  { label: 'Historical Log', icon: <HistoryIcon />, path: '/log' },
  { label: 'Contacts', icon: <PeopleIcon />, path: '/contacts' },
];

export default function AdminLayout() {
  const [open, setOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const user = useCurrentUser();
  const drawerWidth = open ? DRAWER_WIDTH : COLLAPSED_WIDTH;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          transition: 'width 0.2s',
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            transition: 'width 0.2s',
            overflowX: 'hidden',
            bgcolor: 'primary.main',
            color: '#fff',
          },
        }}
      >
        {/* Logo area */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: open ? 'flex-start' : 'center',
            px: open ? 2 : 0,
            py: 2,
            minHeight: 64,
          }}
        >
          <IconButton onClick={() => setOpen(!open)} sx={{ color: '#fff' }}>
            <MenuIcon />
          </IconButton>
          {open && (
            <Typography variant="subtitle1" fontWeight={700} noWrap sx={{ ml: 1 }}>
              SEABOARD FOODS
            </Typography>
          )}
        </Box>

        {/* Nav items */}
        <List sx={{ mt: 1 }}>
          {NAV_ITEMS.map((item) => {
            const active = location.pathname === item.path;
            return (
              <ListItemButton
                key={item.path}
                onClick={() => navigate(item.path)}
                sx={{
                  minHeight: 48,
                  px: 2.5,
                  bgcolor: active ? 'rgba(240,104,46,0.25)' : 'transparent',
                  borderLeft: active ? '4px solid #F0682E' : '4px solid transparent',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.12)' },
                }}
              >
                <ListItemIcon sx={{ color: active ? '#F0682E' : '#fff', minWidth: 40 }}>
                  {item.icon}
                </ListItemIcon>
                {open && (
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontWeight: active ? 700 : 400,
                      color: active ? '#F0682E' : '#fff',
                    }}
                  />
                )}
              </ListItemButton>
            );
          })}
        </List>
      </Drawer>

      {/* Main area */}
      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Top bar */}
        <AppBar
          position="static"
          color="inherit"
          elevation={1}
          sx={{ bgcolor: '#fff' }}
        >
          <Toolbar>
            <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700, color: 'primary.main' }}>
              Guymon Visitor Kiosk
            </Typography>
            <Avatar sx={{ bgcolor: 'primary.main', width: 36, height: 36, fontSize: 14, mr: 1 }}>
              {user.initials}
            </Avatar>
            {!import.meta.env.DEV && (
              <Button
                size="small"
                startIcon={<LogoutIcon />}
                onClick={logout}
                sx={{ minHeight: 44 }}
              >
                Logout
              </Button>
            )}
          </Toolbar>
        </AppBar>

        {/* Content */}
        <Box sx={{ flexGrow: 1, p: 3, bgcolor: 'background.default' }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
