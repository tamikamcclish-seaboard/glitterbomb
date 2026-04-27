import { Box, AppBar, Toolbar, Typography, Avatar, IconButton, Tooltip } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../../auth/AuthContext';

export default function GradientHeader() {
  const { user, logout } = useAuth();

  return (
    <AppBar
      position="fixed"
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 1,
        background: 'linear-gradient(135deg, #02519B 0%, #013A6E 60%, #F0682E 100%)',
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Typography variant="h2" sx={{ color: 'white', fontWeight: 900, letterSpacing: '-0.5px' }}>
            Seaboard Foods
          </Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', ml: 1 }}>
            Employee Recognition
          </Typography>
        </Box>
        {user && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Avatar sx={{ width: 32, height: 32, bgcolor: 'secondary.main', fontSize: '0.85rem' }}>
              {user.name.charAt(0).toUpperCase()}
            </Avatar>
            <Typography variant="body2" sx={{ color: 'white' }}>
              {user.name}
            </Typography>
            <Tooltip title="Logout">
              <IconButton size="small" onClick={logout} sx={{ color: 'white' }}>
                <LogoutIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
}
