import { Card, CardContent, Typography, Box, Chip, Button } from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import type { CatalogItem } from '../services/itemService';
import { getCategoryIcon } from '../utils/iconMap';

interface ProductCardProps {
  item: CatalogItem;
  categoryIcon?: string;
  onAddToCart?: (item: CatalogItem) => void;
}

export default function ProductCard({ item, categoryIcon, onAddToCart }: ProductCardProps) {
  const Icon = getCategoryIcon(categoryIcon ?? '');

  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform 0.2s, box-shadow 0.2s',
        '@media (prefers-reduced-motion: reduce)': {
          transition: 'none',
        },
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        },
      }}
    >
      <Box
        sx={{
          height: 120,
          backgroundColor: '#f0f4f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon sx={{ fontSize: 48, color: 'primary.light', opacity: 0.7 }} />
      </Box>
      <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }} gutterBottom>
          {item.name}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1, mb: 1 }}>
          {item.description}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 'auto' }}>
          <Chip label={item.categoryName} size="small" variant="outlined" color="primary" />
          {onAddToCart && (
            <Button
              size="small"
              variant="contained"
              startIcon={<AddShoppingCartIcon />}
              onClick={() => onAddToCart(item)}
              sx={{ textTransform: 'none', fontSize: 12 }}
            >
              Add to Cart
            </Button>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
