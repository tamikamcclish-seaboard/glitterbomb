import { useState } from 'react'
import AppBar from '@mui/material/AppBar'
import Toolbar from '@mui/material/Toolbar'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Tooltip from '@mui/material/Tooltip'
import MenuIcon from '@mui/icons-material/Menu'
import AddIcon from '@mui/icons-material/Add'
import LogoutIcon from '@mui/icons-material/Logout'
import { useSwaUser } from '../hooks/useSwaUser'
import { logout } from '../auth/swaAuth'
import { QuickAddModal } from '../features/work-items/QuickAddModal'

interface AppHeaderProps {
  sidebarOpen: boolean
  onToggleSidebar: () => void
  drawerWidth: number
}

export default function AppHeader({
  onToggleSidebar,
}: AppHeaderProps) {
  const user = useSwaUser()
  const [quickAddOpen, setQuickAddOpen] = useState(false)

  return (
    <>
      <AppBar
        position="fixed"
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          background: 'linear-gradient(135deg, #01397a, #02519B)',
          boxShadow: '0 2px 8px rgba(1,57,122,0.3)',
        }}
      >
        <Toolbar sx={{ gap: 1 }}>
          {/* Hamburger */}
          <IconButton
            color="inherit"
            aria-label="toggle sidebar"
            onClick={onToggleSidebar}
            edge="start"
            sx={{ mr: 1 }}
          >
            <MenuIcon />
          </IconButton>

          {/* Brand */}
          <Typography variant="h6" component="div" fontWeight={700} sx={{ letterSpacing: 0.5 }}>
            Work Cockpit
          </Typography>

          <Box sx={{ flexGrow: 1 }} />

          {/* Quick Add */}
          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon />}
            onClick={() => setQuickAddOpen(true)}
            aria-label="New work item"
            sx={{
              bgcolor: '#F0682E',
              '&:hover': { bgcolor: '#d4551f' },
              mr: 1,
              display: { xs: 'none', sm: 'flex' },
            }}
          >
            New
          </Button>
          <Tooltip title="New work item">
            <IconButton
              color="inherit"
              size="small"
              onClick={() => setQuickAddOpen(true)}
              aria-label="New work item"
              sx={{ display: { xs: 'flex', sm: 'none' } }}
            >
              <AddIcon />
            </IconButton>
          </Tooltip>

          {/* User display name */}
          <Typography variant="body2" sx={{ opacity: 0.9, display: { xs: 'none', sm: 'block' } }}>
            {user.displayName}
          </Typography>

          {/* Logout */}
          <Tooltip title="Sign out">
            <IconButton
              color="inherit"
              size="small"
              onClick={logout}
              aria-label="sign out"
            >
              <LogoutIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
      />
    </>
  )
}
