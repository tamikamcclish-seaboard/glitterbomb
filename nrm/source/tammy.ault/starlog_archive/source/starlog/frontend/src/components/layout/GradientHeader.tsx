import { useState } from 'react';
import type { MouseEvent, KeyboardEvent } from 'react';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import InputBase from '@mui/material/InputBase';
import IconButton from '@mui/material/IconButton';
import Avatar from '@mui/material/Avatar';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import type { Theme } from '@mui/material/styles';
import SearchIcon from '@mui/icons-material/Search';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../../auth/useAuth';

const HEADER_HEIGHT = 60;

interface GradientHeaderProps {
  onToggleSidebar: () => void;
}

export function GradientHeader({ onToggleSidebar }: GradientHeaderProps) {
  const { user } = useAuth();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleUserMenuOpen = (e: MouseEvent<HTMLElement>) => {
    setAnchorEl(e.currentTarget);
  };

  const handleUserMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleUserMenuClose();
    window.location.href = '/.auth/logout';
  };

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        height: HEADER_HEIGHT,
        background: 'linear-gradient(135deg, #013a6e 0%, #02519B 60%, #0369c7 100%)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
        zIndex: (t: Theme) => t.zIndex.drawer + 1,
      }}
    >
      <Toolbar
        sx={{
          height: HEADER_HEIGHT,
          minHeight: `${HEADER_HEIGHT}px !important`,
          px: { xs: 1.5, sm: 2.5 },
          gap: 1,
        }}
      >
        {/* Hamburger toggle */}
        <IconButton
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar navigation"
          sx={{ color: '#fff', mr: 1 }}
        >
          <MenuIcon />
        </IconButton>

        {/* Logo */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: { md: 160 } }}>
          <Box>
            <Typography
              sx={{
                fontSize: 20,
                fontWeight: 900,
                color: '#fff',
                letterSpacing: '-0.3px',
                lineHeight: 1.2,
              }}
            >
              <Box component="span" sx={{ color: '#F0682E' }}>★</Box> STARLOG
            </Typography>
            <Typography
              sx={{
                fontSize: 10,
                color: 'rgba(255,255,255,0.6)',
                letterSpacing: '1.5px',
                textTransform: 'uppercase',
                fontWeight: 600,
                lineHeight: 1,
              }}
            >
              Seaboard Foods
            </Typography>
          </Box>
        </Box>

        {/* Search */}
        <Box
          sx={{
            flex: 1,
            maxWidth: 400,
            ml: 4,
            position: 'relative',
            display: { xs: 'none', md: 'flex' },
            alignItems: 'center',
          }}
        >
          <SearchIcon
            sx={{
              position: 'absolute',
              left: 12,
              color: 'rgba(255,255,255,0.5)',
              fontSize: 18,
              pointerEvents: 'none',
            }}
          />
          <InputBase
            placeholder="Search modules, reports, resources..."
            aria-label="Global search"
            sx={{
              width: '100%',
              bgcolor: 'rgba(255,255,255,0.15)',
              borderRadius: '20px',
              px: 2,
              pl: '38px',
              py: 0.75,
              color: '#fff',
              fontSize: 13,
              fontFamily: '"Lato", sans-serif',
              transition: 'background 0.2s',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' },
              '& .MuiInputBase-input::placeholder': {
                color: 'rgba(255,255,255,0.5)',
                opacity: 1,
              },
              '&.Mui-focused': { bgcolor: 'rgba(255,255,255,0.25)' },
            }}
          />
        </Box>

        <Box sx={{ flex: 1 }} />

        {/* Notification bell */}
        <IconButton aria-label="Notifications" sx={{ color: '#fff' }}>
          <NotificationsNoneIcon />
        </IconButton>

        {/* User section */}
        <Box
          onClick={handleUserMenuOpen}
          role="button"
          tabIndex={0}
          aria-label="User menu"
          onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
            if (e.key === 'Enter' || e.key === ' ') handleUserMenuOpen(e as unknown as MouseEvent<HTMLElement>);
          }}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            color: '#fff',
            cursor: 'pointer',
            px: 1.5,
            py: 0.75,
            borderRadius: 1,
            transition: 'background 0.2s',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' },
          }}
        >
          <Box sx={{ textAlign: 'right', display: { xs: 'none', sm: 'block' } }}>
            <Typography sx={{ fontSize: 13, fontWeight: 600, lineHeight: 1.3 }}>
              {user?.displayName ?? 'User'}
            </Typography>
            <Typography sx={{ fontSize: 11, opacity: 0.7, lineHeight: 1 }}>
              {user?.role ?? 'Resource'}
            </Typography>
          </Box>
          <Avatar
            sx={{
              width: 34,
              height: 34,
              bgcolor: '#F0682E',
              fontSize: 14,
              fontWeight: 700,
              border: '2px solid rgba(255,255,255,0.3)',
            }}
          >
            {user?.initials ?? 'U'}
          </Avatar>
        </Box>

        {/* User dropdown menu */}
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleUserMenuClose}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          slotProps={{
            paper: {
              sx: { mt: 1, minWidth: 180 },
            },
          }}
        >
          <MenuItem disabled>
            <ListItemText
              primary={user?.displayName}
              secondary={user?.email}
              primaryTypographyProps={{ fontWeight: 600, fontSize: 13 }}
              secondaryTypographyProps={{ fontSize: 12 }}
            />
          </MenuItem>
          <Divider />
          <MenuItem onClick={handleLogout}>
            <ListItemIcon>
              <LogoutIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Sign out" primaryTypographyProps={{ fontSize: 13 }} />
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
