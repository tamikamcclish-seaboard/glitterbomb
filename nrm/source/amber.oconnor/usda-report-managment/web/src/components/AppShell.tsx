import React, { useState } from 'react'
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Chip,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import AgricultureIcon from '@mui/icons-material/Agriculture'
import LogoutIcon from '@mui/icons-material/Logout'
import ListAltIcon from '@mui/icons-material/ListAlt'
import ArchiveIcon from '@mui/icons-material/Archive'
import AccountCircleIcon from '@mui/icons-material/AccountCircle'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useCurrentUser } from '../auth/UserProvider'
import { logout } from '../auth/swaAuth'

const DRAWER_WIDTH = 240
const DRAWER_COLLAPSED_WIDTH = 56

interface NavItemProps {
  label: string
  to: string
  icon: React.ReactNode
  count?: number
  collapsed?: boolean
}

function NavItem({ label, to, icon, count, collapsed }: NavItemProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const isActive = location.pathname === to

  const button = (
    <ListItemButton
      onClick={() => navigate(to)}
      sx={{
        borderLeft: isActive ? '4px solid #D45A27' : '4px solid transparent',
        backgroundColor: isActive ? 'rgba(2, 81, 155, 0.12)' : 'transparent',
        color: isActive ? '#02519B' : 'text.secondary',
        py: 1.5,
        justifyContent: collapsed ? 'center' : 'initial',
        px: collapsed ? 1 : 2,
        '&:hover': {
          backgroundColor: isActive
            ? 'rgba(2, 81, 155, 0.18)'
            : 'rgba(0, 0, 0, 0.04)',
        },
      }}
    >
      <ListItemIcon sx={{ color: 'inherit', minWidth: collapsed ? 'auto' : 40, justifyContent: 'center' }}>
        {count !== undefined ? (
          <Badge badgeContent={count} color="primary" max={999}>
            {icon}
          </Badge>
        ) : (
          icon
        )}
      </ListItemIcon>
      {!collapsed && (
        <ListItemText
          primary={label}
          primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: isActive ? 700 : 400 }}
        />
      )}
    </ListItemButton>
  )

  return collapsed ? <Tooltip title={label} placement="right">{button}</Tooltip> : button
}

interface AppShellProps {
  activeCount: number
  inactiveCount: number
}

export default function AppShell({ activeCount, inactiveCount }: AppShellProps) {
  const theme = useTheme()
  const user = useCurrentUser()
  const [collapsed, setCollapsed] = useState(false)
  const drawerWidth = collapsed ? DRAWER_COLLAPSED_WIDTH : DRAWER_WIDTH

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        sx={{
          background: 'linear-gradient(135deg, #013d76 0%, #02519B 100%)',
          zIndex: theme.zIndex.drawer + 1,
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AgricultureIcon sx={{ color: '#fff' }} />
            <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700 }}>
              USDA Report Management
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Chip
              label={user.initials}
              avatar={
                <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)' }}>
                  <AccountCircleIcon fontSize="small" sx={{ color: '#fff' }} />
                </Avatar>
              }
              variant="outlined"
              sx={{
                color: '#fff',
                borderColor: 'rgba(255,255,255,0.5)',
                fontWeight: 700,
                fontSize: '0.8125rem',
              }}
            />
            <IconButton
              onClick={logout}
              sx={{ color: '#fff' }}
              aria-label="Logout"
              size="small"
            >
              <LogoutIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          transition: theme.transitions.create('width', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
          }),
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            mt: '64px',
            background: '#fff',
            borderRight: '1px solid rgba(0,0,0,0.08)',
            boxSizing: 'border-box',
            overflowX: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            transition: theme.transitions.create('width', {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.enteringScreen,
            }),
          },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: collapsed ? 'center' : 'flex-end', p: 1, borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
          <IconButton
            onClick={() => setCollapsed(c => !c)}
            size="small"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            sx={{ color: 'text.secondary' }}
          >
            {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
          </IconButton>
        </Box>

        <List disablePadding>
          <NavItem
            label="Active Reports"
            to="/"
            icon={<ListAltIcon />}
            count={activeCount}
            collapsed={collapsed}
          />
          <NavItem
            label="Inactive Reports"
            to="/inactive"
            icon={<ArchiveIcon />}
            count={inactiveCount}
            collapsed={collapsed}
          />
        </List>
      </Drawer>

      <Box
        component="main"
        sx={{
          minHeight: '100vh',
          backgroundColor: '#F6F6F6',
          pt: 'calc(64px + 24px)', pb: 3, px: 3,
          flexGrow: 1,
        }}
      >
        <Outlet />
      </Box>
    </Box>
  )
}
