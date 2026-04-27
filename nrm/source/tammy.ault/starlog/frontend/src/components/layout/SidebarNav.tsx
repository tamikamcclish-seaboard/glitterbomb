import { useLocation, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import DashboardIcon from '@mui/icons-material/Dashboard';
import EditCalendarIcon from '@mui/icons-material/EditCalendar';
import AssessmentIcon from '@mui/icons-material/Assessment';
import GroupsIcon from '@mui/icons-material/Groups';
import SettingsIcon from '@mui/icons-material/Settings';
import EmailIcon from '@mui/icons-material/Email';
import { useAuth } from '../../auth/useAuth';
import type { UserRole } from '../../types';

export const SIDEBAR_WIDTH = 240;
export const SIDEBAR_COLLAPSED_WIDTH = 64;

interface NavItem {
  label: string;
  path: string;
  icon: JSX.Element;
  minimumRole?: UserRole;
}

const ROLE_HIERARCHY: Record<UserRole, number> = {
  Resource: 0,
  Manager: 1,
  Admin: 2,
};

const NAV_ITEMS: { section: string; items: NavItem[] }[] = [
  {
    section: 'Main',
    items: [
      { label: 'Dashboard', path: '/', icon: <DashboardIcon /> },
      { label: 'Time Entry', path: '/time-entry', icon: <EditCalendarIcon /> },
    ],
  },
  {
    section: 'Management',
    items: [
      { label: 'Team Dashboard', path: '/team', icon: <GroupsIcon />, minimumRole: 'Manager' },
      { label: 'Reports', path: '/reports', icon: <AssessmentIcon /> },
    ],
  },
  {
    section: 'System',
    items: [
      { label: 'Administration', path: '/admin', icon: <SettingsIcon />, minimumRole: 'Admin' },
      { label: 'Email Preview', path: '/admin/email-preview', icon: <EmailIcon />, minimumRole: 'Admin' },
    ],
  },
];

interface SidebarNavProps {
  collapsed: boolean;
}

export function SidebarNav({ collapsed }: SidebarNavProps) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const userRole = (user?.role as UserRole) ?? 'Resource';
  const userLevel = ROLE_HIERARCHY[userRole] ?? 0;

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/' || location.pathname === '/dashboard';
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(path);
  };

  const visibleSections = NAV_ITEMS
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        if (!item.minimumRole) return true;
        return userLevel >= ROLE_HIERARCHY[item.minimumRole];
      }),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <Box
      component="nav"
      aria-label="Main navigation"
      sx={{
        width: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH,
        minWidth: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH,
        bgcolor: '#fff',
        borderRight: '1px solid',
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '2px 0 8px rgba(0,0,0,0.04)',
        overflowY: 'auto',
        overflowX: 'hidden',
        transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1), min-width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        flexShrink: 0,
        /* Custom scrollbar per design system */
        '&::-webkit-scrollbar': { width: 6 },
        '&::-webkit-scrollbar-track': { background: 'transparent' },
        '&::-webkit-scrollbar-thumb': {
          background: 'rgba(2, 81, 155, 0.3)',
          borderRadius: '3px',
          '&:hover': { background: 'rgba(2, 81, 155, 0.5)' },
        },
      }}
    >
      <List component="div" sx={{ py: 1.5 }}>
        {visibleSections.map((section, sectionIdx) => (
          <Box key={section.section}>
            {sectionIdx > 0 && (
              <Divider sx={{ mx: collapsed ? 1 : 2, my: 1 }} />
            )}

            {/* Section label */}
            {!collapsed && (
              <Typography
                sx={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '1.5px',
                  color: '#999',
                  px: 2.5,
                  pt: sectionIdx === 0 ? 0.5 : 2,
                  pb: 0.75,
                }}
              >
                {section.section}
              </Typography>
            )}

            {/* Nav items */}
            {section.items.map((item) => {
              const active = isActive(item.path);
              const button = (
                <ListItemButton
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  selected={active}
                  aria-current={active ? 'page' : undefined}
                  sx={{
                    py: 1.25,
                    px: collapsed ? 'auto' : 2.5,
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    borderLeft: '3px solid',
                    borderLeftColor: active ? 'primary.main' : 'transparent',
                    bgcolor: active ? 'background.card' : 'transparent',
                    color: active ? 'primary.main' : 'text.primary',
                    fontWeight: active ? 700 : 600,
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                    '&:hover': {
                      bgcolor: 'background.card',
                      color: 'primary.main',
                    },
                    '&.Mui-selected': {
                      bgcolor: 'background.card',
                      color: 'primary.main',
                      '&:hover': {
                        bgcolor: 'background.card',
                      },
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: 'inherit',
                      minWidth: collapsed ? 0 : 36,
                      justifyContent: 'center',
                      '& .MuiSvgIcon-root': { fontSize: 20 },
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                  {!collapsed && (
                    <ListItemText
                      primary={item.label}
                      primaryTypographyProps={{
                        fontSize: 13,
                        fontWeight: 'inherit',
                      }}
                    />
                  )}
                </ListItemButton>
              );

              if (collapsed) {
                return (
                  <Tooltip key={item.path} title={item.label} placement="right" arrow>
                    {button}
                  </Tooltip>
                );
              }

              return button;
            })}
          </Box>
        ))}
      </List>
    </Box>
  );
}
