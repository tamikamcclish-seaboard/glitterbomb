import { Grid } from '@mui/material';
import type { Category } from '../services/itemService';
import CategoryCard from './CategoryCard';

interface CategoryGridProps {
  categories: Category[];
}

export default function CategoryGrid({ categories }: CategoryGridProps) {
  return (
    <Grid container spacing={2}>
      {categories.map(cat => (
        <Grid key={cat.id} size={{ xs: 6, sm: 4, md: 3 }}>
          <CategoryCard category={cat} />
        </Grid>
      ))}
    </Grid>
  );
}
