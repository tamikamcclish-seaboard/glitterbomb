import { useNavigate } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  InputBase,
  Badge,
  Avatar,
  Box,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import FarmSelector from './FarmSelector';
import { useCurrentUser } from '../auth/UserProvider';
import { useSearch } from '../hooks/useSearch';
import { useCart } from '../hooks/useCart';

interface AppHeaderProps {
  onMenuToggle: () => void;
  onCartToggle: () => void;
}

export default function AppHeader({ onMenuToggle, onCartToggle }: AppHeaderProps) {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const { totalItems } = useCart();
  const { searchQuery, onSearch, clearSearch } = useSearch();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    onSearch(value);
    if (value.trim()) {
      navigate('/shop');
    }
  };

  const handleClear = () => {
    clearSearch();
  };

  return (
    <AppBar
      position="static"
      sx={{
        background: 'linear-gradient(135deg, #1a5d1a 0%, #2e7d32 50%, #4caf50 100%)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
      }}
    >
      <Toolbar sx={{ gap: 2 }}>
        <IconButton color="inherit" edge="start" onClick={onMenuToggle}>
          <MenuIcon />
        </IconButton>

        <WarehouseIcon sx={{ fontSize: 28 }} />
        <Typography variant="h6" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
          Farm Procurement
        </Typography>

        <FarmSelector />

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'rgba(255,255,255,0.15)',
            borderRadius: 50,
            px: 2,
            py: 0.5,
            flex: 1,
            maxWidth: 500,
            mx: 2,
            '&:hover': { backgroundColor: 'rgba(255,255,255,0.25)' },
          }}
        >
          <SearchIcon sx={{ mr: 1, color: 'rgba(255,255,255,0.7)' }} />
          <InputBase
            placeholder="Search items..."
            value={searchQuery}
            onChange={handleSearchChange}
            sx={{ color: 'white', flex: 1, '& ::placeholder': { color: 'rgba(255,255,255,0.7)' } }}
          />
          {searchQuery && (
            <IconButton size="small" onClick={handleClear} sx={{ color: 'rgba(255,255,255,0.7)' }}>
              <ClearIcon fontSize="small" />
            </IconButton>
          )}
        </Box>

        <Box sx={{ flexGrow: 1 }} />

        <IconButton color="inherit" onClick={onCartToggle} data-testid="cart-button">
          <Badge badgeContent={totalItems} color="error" showZero={false}>
            <ShoppingCartIcon />
          </Badge>
        </IconButton>

        <Avatar
          sx={{
            width: 36,
            height: 36,
            fontSize: 14,
            fontWeight: 700,
            bgcolor: 'rgba(255,255,255,0.2)',
          }}
        >
          {user.initials}
        </Avatar>
      </Toolbar>
    </AppBar>
  );
}
