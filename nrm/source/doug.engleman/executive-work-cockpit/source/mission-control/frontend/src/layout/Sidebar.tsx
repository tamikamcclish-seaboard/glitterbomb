import Drawer from '@mui/material/Drawer'
import Box from '@mui/material/Box'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Tooltip from '@mui/material/Tooltip'
import Divider from '@mui/material/Divider'
import DashboardIcon from '@mui/icons-material/Dashboard'
import ListAltIcon from '@mui/icons-material/ListAlt'
import PersonOffIcon from '@mui/icons-material/PersonOff'
import PauseCircleIcon from '@mui/icons-material/PauseCircle'
import DoneAllIcon from '@mui/icons-material/DoneAll'
import CancelIcon from '@mui/icons-material/Cancel'
import SettingsIcon from '@mui/icons-material/Settings'
import { useNavigate, useLocation } from 'react-router-dom'

const NAV_ITEMS = [
  { label: 'Dashboard',         icon: <DashboardIcon />,  path: '/' },
  { label: 'All Work Items',    icon: <ListAltIcon />,    path: '/work-items' },
  { label: 'Delegation Decay',  icon: <PersonOffIcon />,  path: '/decay' },
  { label: 'On Hold Review',    icon: <PauseCircleIcon />, path: '/on-hold' },
  { label: 'Closed Items',      icon: <DoneAllIcon />,    path: '/closed' },
  { label: 'Cancelled Items',   icon: <CancelIcon />,     path: '/cancelled' },
]

interface SidebarProps {
  open: boolean
  drawerWidth: number
  collapsedWidth: number
  isMobile: boolean
  onClose: () => void
}

export default function Sidebar({
  open,
  drawerWidth,
  collapsedWidth,
  isMobile,
  onClose,
}: SidebarProps) {
  const navigate = useNavigate()
  const location = useLocation()

  const currentWidth = open ? drawerWidth : collapsedWidth

  const nav = (path: string) => {
    navigate(path)
    if (isMobile) onClose()
  }

  return (
    <Drawer
      variant={isMobile ? 'temporary' : 'permanent'}
      open={isMobile ? open : true}
      onClose={onClose}
      sx={{
        width: currentWidth,
        flexShrink: 0,
        whiteSpace: 'nowrap',
        '& .MuiDrawer-paper': {
          width: currentWidth,
          overflowX: 'hidden',
          boxSizing: 'border-box',
          pt: '64px',
          transition: (theme) =>
            theme.transitions.create('width', {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.leavingScreen,
            }),
          borderRight: '1px solid rgba(0,0,0,0.08)',
        },
      }}
    >
      <Box sx={{ overflow: 'hidden' }}>
        <List dense>
          {NAV_ITEMS.map(({ label, icon, path }) => {
            const active = location.pathname === path
            return (
              <Tooltip
                key={path}
                title={open ? '' : label}
                placement="right"
                arrow
              >
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => nav(path)}
                    selected={active}
                    sx={{
                      px: 2,
                      py: 1.5,
                      '&.Mui-selected': {
                        bgcolor: 'rgba(2,81,155,0.1)',
                        borderRight: '3px solid #02519B',
                        '& .MuiListItemIcon-root': { color: 'primary.main' },
                        '& .MuiListItemText-primary': {
                          color: 'primary.main',
                          fontWeight: 700,
                        },
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: open ? 40 : 'auto',
                        color: active ? 'primary.main' : 'text.secondary',
                      }}
                    >
                      {icon}
                    </ListItemIcon>
                    {open && <ListItemText primary={label} />}
                  </ListItemButton>
                </ListItem>
              </Tooltip>
            )
          })}
        </List>

        <Divider />

        <List dense>
          <Tooltip title={open ? '' : 'Settings'} placement="right" arrow>
            <ListItem disablePadding>
              <ListItemButton
                onClick={() => nav('/settings')}
                selected={location.pathname === '/settings'}
                sx={{ px: 2, py: 1.5 }}
              >
                <ListItemIcon sx={{ minWidth: open ? 40 : 'auto', color: 'text.secondary' }}>
                  <SettingsIcon />
                </ListItemIcon>
                {open && <ListItemText primary="Settings" />}
              </ListItemButton>
            </ListItem>
          </Tooltip>
        </List>
      </Box>
    </Drawer>
  )
}
