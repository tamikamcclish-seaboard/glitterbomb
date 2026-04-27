import { AppBar, Toolbar, Typography, Box, Avatar } from '@mui/material';
import { useCurrentUser } from '../auth/UserProvider';

export default function AppHeader() {
  const user = useCurrentUser();

  return (
    <AppBar
      position="sticky"
      elevation={1}
      sx={{
        bgcolor: '#F7FAFF',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Toolbar sx={{ gap: 1.5 }}>
        <Box
          aria-hidden="true"
          sx={{
            width: 40,
            height: 40,
            bgcolor: 'primary.main',
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 700,
            fontSize: 18,
          }}
        >
          D
        </Box>
        <Typography sx={{ fontWeight: 700, fontSize: 20, color: 'text.primary', flexGrow: 1 }}>
          <Box component="span" sx={{ color: 'primary.main' }}>Damco</Box> Document Tracker
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 0.5, borderRadius: 6, border: '1px solid', borderColor: 'divider', bgcolor: '#fff' }}>
          <Avatar
            sx={{
              width: 32,
              height: 32,
              fontSize: 13,
              fontWeight: 700,
              background: 'linear-gradient(135deg, #02519B, #F0682E)',
            }}
          >
            {user.initials}
          </Avatar>
          <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
            <Typography sx={{ fontWeight: 600, fontSize: 13, color: 'text.primary', lineHeight: 1.3 }}>
              {user.displayName}
            </Typography>
          </Box>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
