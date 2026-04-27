import { Box, Typography, IconButton, Chip } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import type { CartEntry } from '../hooks/useCart';
import { getCategoryIcon } from '../utils/iconMap';

interface CartItemProps {
  entry: CartEntry;
  categoryIcon?: string;
  onUpdateQty: (itemId: number, qty: number) => void;
  onRemove: (itemId: number) => void;
}

export default function CartItem({ entry, categoryIcon, onUpdateQty, onRemove }: CartItemProps) {
  const Icon = getCategoryIcon(categoryIcon ?? '');

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        py: 1.5,
        px: 2,
        borderBottom: '1px solid #eee',
      }}
    >
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: 1,
          backgroundColor: '#f0f4f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon sx={{ fontSize: 20, color: 'primary.light' }} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
          {entry.item.name}
        </Typography>
        <Chip label={entry.item.categoryName} size="small" variant="outlined" sx={{ fontSize: 10, height: 18, mt: 0.25 }} />
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <IconButton
          size="small"
          onClick={() => onUpdateQty(entry.item.id, entry.quantity - 1)}
          disabled={entry.quantity <= 1}
        >
          <RemoveIcon fontSize="small" />
        </IconButton>
        <Typography variant="body2" sx={{ fontWeight: 600, minWidth: 24, textAlign: 'center' }}>
          {entry.quantity}
        </Typography>
        <IconButton size="small" onClick={() => onUpdateQty(entry.item.id, entry.quantity + 1)}>
          <AddIcon fontSize="small" />
        </IconButton>
      </Box>
      <IconButton size="small" onClick={() => onRemove(entry.item.id)} color="error">
        <DeleteOutlineIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}
