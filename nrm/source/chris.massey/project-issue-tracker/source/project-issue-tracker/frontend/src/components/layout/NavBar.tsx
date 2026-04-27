import { AppBar, Box, Button, Chip, Toolbar, Typography } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { useUser } from '../../auth/UserContext'
import { useSession } from '../../store/SessionContext'

export default function NavBar() {
  const navigate = useNavigate()
  const { user } = useUser()
  const { activeRole, eligibleRoles } = useSession()

  return (
    <AppBar position="fixed" sx={{ bgcolor: '#02519B', zIndex: (t) => t.zIndex.drawer + 1 }}>
      <Toolbar variant="dense" sx={{ minHeight: 56, gap: 1.5 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', whiteSpace: 'nowrap' }}>
          ?? Project Issue Tracker
        </Typography>
        <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {user && (
            <Typography variant="body2" sx={{ whiteSpace: 'nowrap' }}>
              {user.displayName}
            </Typography>
          )}
          {activeRole && (
            <Chip
              label={activeRole}
              size="small"
              sx={{ bgcolor: '#0F4C8A', color: '#fff', fontSize: '0.75rem' }}
            />
          )}
          {eligibleRoles.length > 1 && (
            <Button
              variant="outlined"
              size="small"
              sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap' }}
              onClick={() => navigate('/select-role')}
            >
              Switch Role
            </Button>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  )
}
