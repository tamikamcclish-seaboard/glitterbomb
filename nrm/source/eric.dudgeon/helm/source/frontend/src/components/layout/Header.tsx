import { AppBar, Toolbar, Typography, IconButton, Avatar, Box, Menu, MenuItem } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';

interface HeaderProps {
  onToggleSidebar: () => void;
}

export default function Header({ onToggleSidebar }: HeaderProps) {
  const { helmUser, swaUser, logout } = useAuth();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const displayName = helmUser
    ? `${helmUser.firstName} ${helmUser.lastName}`
    : swaUser?.userDetails || 'User';

  const initials = helmUser
    ? `${helmUser.firstName[0]}${helmUser.lastName[0]}`.toUpperCase()
    : displayName[0]?.toUpperCase() || 'U';

  return (
    <AppBar position="sticky" elevation={0}>
      <Toolbar>
        <IconButton edge="start" color="inherit" onClick={onToggleSidebar} aria-label="Toggle sidebar navigation" sx={{ mr: 2 }}>
          <MenuIcon />
        </IconButton>
        <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: 1 }}>
          HELM
        </Typography>
        <Typography variant="body2" sx={{ ml: 1, opacity: 0.8 }}>
          Capital Planning
        </Typography>
        <Box sx={{ flex: 1 }} />
        <Typography variant="body2" sx={{ mr: 1.5, display: { xs: 'none', sm: 'block' } }}>
          {displayName}
        </Typography>
        <Avatar
          sx={{ width: 36, height: 36, bgcolor: 'secondary.main', fontSize: 14, cursor: 'pointer' }}
          onClick={(e) => setAnchorEl(e.currentTarget)}
        >
          {initials}
        </Avatar>
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <MenuItem disabled>
            {helmUser?.role ? helmUser.role.charAt(0).toUpperCase() + helmUser.role.slice(1) : 'Loading...'}
          </MenuItem>
          <MenuItem onClick={logout}>Sign Out</MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
