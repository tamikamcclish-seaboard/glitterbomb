import {
  Drawer, List, ListItemButton, ListItemIcon, ListItemText, Toolbar, Box,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import CelebrationIcon from '@mui/icons-material/Celebration';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import PrintIcon from '@mui/icons-material/Print';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import AssessmentIcon from '@mui/icons-material/Assessment';
import SettingsIcon from '@mui/icons-material/Settings';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { hasRole } from '../../auth/swaAuth';

const DRAWER_WIDTH = 240;

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  roles: string[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: <DashboardIcon />, roles: ['HRAdmin'] },
  { label: 'Recognition Events', path: '/events', icon: <CelebrationIcon />, roles: ['HRAdmin'] },
  { label: 'Rewards', path: '/rewards', icon: <CardGiftcardIcon />, roles: ['HRAdmin'] },
  { label: 'Card Queue', path: '/cards', icon: <PrintIcon />, roles: ['HRAdmin'] },
  { label: 'Payroll Exports', path: '/payroll', icon: <AccountBalanceIcon />, roles: ['HRAdmin', 'Payroll'] },
  { label: 'Budgets', path: '/budgets', icon: <AttachMoneyIcon />, roles: ['HRAdmin'] },
  { label: 'Reports', path: '/reports', icon: <AssessmentIcon />, roles: ['HRAdmin', 'Payroll'] },
  { label: 'Configuration', path: '/config', icon: <SettingsIcon />, roles: ['HRAdmin'] },
  { label: 'Team Calendar', path: '/manager', icon: <CalendarMonthIcon />, roles: ['HRAdmin', 'Manager'] },
];

export default function SidebarNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const visibleItems = navItems.filter((item) =>
    item.roles.some((r) => hasRole(user, r))
  );

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          boxSizing: 'border-box',
          borderRight: '1px solid rgba(0,0,0,0.08)',
          bgcolor: 'background.paper',
        },
      }}
    >
      <Toolbar />
      <Box sx={{ overflow: 'auto', mt: 1 }}>
        <List>
          {visibleItems.map((item) => (
            <ListItemButton
              key={item.path}
              selected={location.pathname === item.path}
              onClick={() => navigate(item.path)}
              sx={{
                mx: 1,
                borderRadius: 1,
                mb: 0.5,
                '&.Mui-selected': {
                  bgcolor: 'primary.main',
                  color: 'white',
                  '& .MuiListItemIcon-root': { color: 'white' },
                  '&:hover': { bgcolor: 'primary.dark' },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} slotProps={{ primary: { variant: 'body2', sx: { fontWeight: 600 } } }} />
            </ListItemButton>
          ))}
        </List>
      </Box>
    </Drawer>
  );
}

export { DRAWER_WIDTH };
