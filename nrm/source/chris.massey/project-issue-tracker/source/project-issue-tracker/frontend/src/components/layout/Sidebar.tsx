import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Collapse,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material'
import DashboardIcon from '@mui/icons-material/Dashboard'
import FolderOpenIcon from '@mui/icons-material/FolderOpen'
import SettingsIcon from '@mui/icons-material/Settings'
import ManageSearchIcon from '@mui/icons-material/ManageSearch'
import GroupsIcon from '@mui/icons-material/Groups'
import BadgeIcon from '@mui/icons-material/Badge'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import ExpandLessIcon from '@mui/icons-material/ExpandLess'
import { useSession } from '../../store/SessionContext'

const DRAWER_WIDTH = 220
const TOPBAR_HEIGHT = 56

function SectionLabel({ text }: { text: string }) {
  return (
    <Typography
      variant="caption"
      sx={{
        display: 'block',
        px: 2,
        pt: 1.5,
        pb: 0.5,
        color: 'rgba(255,255,255,0.45)',
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
        fontSize: '0.7rem',
      }}
    >
      {text}
    </Typography>
  )
}

interface NavItem {
  label: string
  icon: React.ReactNode
  path: string
  indent?: boolean
}

function NavButton({ item, active }: { item: NavItem; active: boolean }) {
  const navigate = useNavigate()
  return (
    <ListItemButton
      onClick={() => navigate(item.path)}
      sx={{
        pl: item.indent ? 4 : 2,
        py: item.indent ? 0.875 : 1.125,
        borderLeft: active ? '3px solid #fff' : '3px solid transparent',
        bgcolor: active ? 'rgba(255,255,255,0.15)' : 'transparent',
        color: active ? '#fff' : 'rgba(255,255,255,0.8)',
        '&:hover': { bgcolor: 'rgba(255,255,255,0.08)', color: '#fff' },
      }}
    >
      <ListItemIcon sx={{ color: 'inherit', minWidth: 32 }}>{item.icon}</ListItemIcon>
      <ListItemText
        primary={item.label}
        primaryTypographyProps={{ fontSize: item.indent ? '0.82rem' : '0.875rem' }}
      />
    </ListItemButton>
  )
}

export default function Sidebar() {
  const location = useLocation()
  const { activeRole } = useSession()
  const isAdmin = activeRole === 'Admin'
  const [settingsOpen, setSettingsOpen] = useState(true)

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/'
    if (path === '/project') return location.pathname === '/project' || location.pathname.startsWith('/project/')
    if (path === '/projects/new') return location.pathname === '/projects/new'
    if (path === '/projects') return location.pathname === '/projects'
    return location.pathname.startsWith(path)
  }

  const navItems: NavItem[] = [
    { label: 'Dashboard', icon: <DashboardIcon fontSize="small" />, path: '/' },
    { label: 'Projects', icon: <FolderOpenIcon fontSize="small" />, path: '/project' },
  ]

  const adminItems: NavItem[] = [
    { label: 'Manage Projects', icon: <ManageSearchIcon fontSize="small" />, path: '/projects', indent: true },
    { label: 'Teams', icon: <GroupsIcon fontSize="small" />, path: '/settings/teams', indent: true },
    { label: 'Project Roles', icon: <BadgeIcon fontSize="small" />, path: '/settings/roles', indent: true },
  ]

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          top: TOPBAR_HEIGHT,
          bgcolor: '#1a2332',
          borderRight: 'none',
          overflowX: 'hidden',
        },
      }}
    >
      <List disablePadding>
        <SectionLabel text="Navigation" />
        {navItems.map((item) => (
          <NavButton key={item.path} item={item} active={isActive(item.path)} />
        ))}

        {isAdmin && (
          <>
            <SectionLabel text="Settings" />
            <ListItemButton
              onClick={() => setSettingsOpen((prev) => !prev)}
              sx={{
                pl: 2,
                py: 1.125,
                borderLeft: '3px solid transparent',
                color: 'rgba(255,255,255,0.8)',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.08)', color: '#fff' },
              }}
            >
              <ListItemIcon sx={{ color: 'inherit', minWidth: 32 }}>
                <SettingsIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary="Settings"
                primaryTypographyProps={{ fontSize: '0.875rem' }}
              />
              {settingsOpen ? (
                <ExpandLessIcon sx={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.6)' }} />
              ) : (
                <ExpandMoreIcon sx={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.6)' }} />
              )}
            </ListItemButton>
            <Collapse in={settingsOpen}>
              <List disablePadding>
                {adminItems.map((item) => (
                  <NavButton key={item.path + item.label} item={item} active={isActive(item.path)} />
                ))}
              </List>
            </Collapse>
          </>
        )}
      </List>
    </Drawer>
  )
}
