import { Grid, Typography, Box } from '@mui/material';
import type { CatalogItem } from '../services/itemService';
import type { Category } from '../services/itemService';
import ProductCard from './ProductCard';

interface ProductGridProps {
  items: CatalogItem[];
  categories?: Category[];
  onAddToCart?: (item: CatalogItem) => void;
}

export default function ProductGrid({ items, categories, onAddToCart }: ProductGridProps) {
  const iconLookup = new Map(categories?.map(c => [c.id, c.icon]) ?? []);

  if (items.length === 0) {
    return (
      <Box sx={{ py: 4, textAlign: 'center' }}>
        <Typography color="text.secondary">No items found.</Typography>
      </Box>
    );
  }

  return (
    <Grid container spacing={2}>
      {items.map(item => (
        <Grid key={item.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
          <ProductCard
            item={item}
            categoryIcon={iconLookup.get(item.categoryId)}
            onAddToCart={onAddToCart}
          />
        </Grid>
      ))}
    </Grid>
  );
}
