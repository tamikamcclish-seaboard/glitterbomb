import { useState } from 'react'
import Box from '@mui/material/Box'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import AppHeader from './AppHeader'
import Sidebar from './Sidebar'

const DRAWER_WIDTH = 256
const DRAWER_COLLAPSED_WIDTH = 64

interface AppLayoutProps {
  children: React.ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const [sidebarOpen, setSidebarOpen] = useState(!isMobile)

  const toggleSidebar = () => setSidebarOpen((v) => !v)

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppHeader
        sidebarOpen={sidebarOpen}
        onToggleSidebar={toggleSidebar}
        drawerWidth={sidebarOpen ? DRAWER_WIDTH : DRAWER_COLLAPSED_WIDTH}
      />
      <Sidebar
        open={sidebarOpen}
        drawerWidth={DRAWER_WIDTH}
        collapsedWidth={DRAWER_COLLAPSED_WIDTH}
        isMobile={isMobile}
        onClose={() => setSidebarOpen(false)}
      />
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          mt: '64px',
          transition: theme.transitions.create('margin', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.leavingScreen,
          }),
          minWidth: 0,
        }}
      >
        {children}
      </Box>
    </Box>
  )
}
