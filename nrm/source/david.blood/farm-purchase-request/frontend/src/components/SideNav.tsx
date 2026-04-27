import { useNavigate, useLocation } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Divider,
  Box,
} from '@mui/material';
import StorefrontIcon from '@mui/icons-material/Storefront';
import AgricultureIcon from '@mui/icons-material/Agriculture';
import BuildIcon from '@mui/icons-material/Build';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import ScienceIcon from '@mui/icons-material/Science';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import HandymanIcon from '@mui/icons-material/Handyman';
import EditNoteIcon from '@mui/icons-material/EditNote';
import InventoryIcon from '@mui/icons-material/Inventory';
import ListAltIcon from '@mui/icons-material/ListAlt';
import { useAuthorization } from '../auth/AuthorizationContext';

const DRAWER_WIDTH = 220;

const shopCategories = [
  { label: 'All Items', path: '/shop', icon: <StorefrontIcon fontSize="small" /> },
  { label: 'Farm Supplies', path: '/shop/farm-supplies', icon: <AgricultureIcon fontSize="small" /> },
  { label: 'Equipment & Parts', path: '/shop/equipment-parts', icon: <BuildIcon fontSize="small" /> },
  { label: 'Feed & Nutrition', path: '/shop/feed-nutrition', icon: <RestaurantIcon fontSize="small" /> },
  { label: 'Chemicals & Treatments', path: '/shop/chemicals-treatments', icon: <ScienceIcon fontSize="small" /> },
  { label: 'PPE & Safety', path: '/shop/ppe-safety', icon: <HealthAndSafetyIcon fontSize="small" /> },
  { label: 'Maintenance & Repair', path: '/shop/maintenance-repair', icon: <HandymanIcon fontSize="small" /> },
  { label: 'Office Supplies', path: '/shop/office-supplies', icon: <EditNoteIcon fontSize="small" /> },
];

interface SideNavProps {
  open: boolean;
}

export default function SideNav({ open }: SideNavProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { role } = useAuthorization();

  const isProcurement = role === 'Procurement' || role === 'admin';

  return (
    <Drawer
      variant="persistent"
      anchor="left"
      open={open}
      sx={{
        width: open ? DRAWER_WIDTH : 0,
        flexShrink: 0,
        transition: 'width 0.2s',
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          position: 'relative',
          borderRight: '1px solid #e0e0e0',
        },
      }}
    >
      <Box sx={{ overflow: 'auto' }}>
        <List
          subheader={
            <ListSubheader sx={{ fontWeight: 700, fontSize: 12, letterSpacing: 1 }}>
              SHOP
            </ListSubheader>
          }
        >
          {shopCategories.map(cat => (
            <ListItemButton
              key={cat.path}
              selected={location.pathname === cat.path}
              onClick={() => navigate(cat.path)}
              sx={{ py: 0.5, pl: 3 }}
            >
              <ListItemIcon sx={{ minWidth: 32 }}>{cat.icon}</ListItemIcon>
              <ListItemText primary={cat.label} slotProps={{ primary: { sx: { fontSize: 13 } } }} />
            </ListItemButton>
          ))}
        </List>

        {isProcurement && (
          <>
            <Divider />
            <List
              subheader={
                <ListSubheader sx={{ fontWeight: 700, fontSize: 12, letterSpacing: 1 }}>
                  ADMIN
                </ListSubheader>
              }
            >
              <ListItemButton
                selected={location.pathname === '/admin/catalog'}
                onClick={() => navigate('/admin/catalog')}
                sx={{ py: 0.5, pl: 3 }}
              >
                <ListItemIcon sx={{ minWidth: 32 }}><InventoryIcon fontSize="small" /></ListItemIcon>
                <ListItemText primary="Catalog" slotProps={{ primary: { sx: { fontSize: 13 } } }} />
              </ListItemButton>
              <ListItemButton
                selected={location.pathname === '/admin/requests'}
                onClick={() => navigate('/admin/requests')}
                sx={{ py: 0.5, pl: 3 }}
              >
                <ListItemIcon sx={{ minWidth: 32 }}><ListAltIcon fontSize="small" /></ListItemIcon>
                <ListItemText primary="Requests" slotProps={{ primary: { sx: { fontSize: 13 } } }} />
              </ListItemButton>
            </List>
          </>
        )}
      </Box>
    </Drawer>
  );
}
