import { useNavigate } from 'react-router-dom';
import { Card, CardActionArea, CardContent, Typography, Box } from '@mui/material';
import type { Category } from '../services/itemService';
import { getCategoryIcon } from '../utils/iconMap';

const categorySlugMap: Record<string, string> = {
  'Farm Supplies': 'farm-supplies',
  'Equipment & Parts': 'equipment-parts',
  'Feed & Nutrition': 'feed-nutrition',
  'Chemicals & Treatments': 'chemicals-treatments',
  'PPE & Safety': 'ppe-safety',
  'Maintenance & Repair': 'maintenance-repair',
  'Office Supplies': 'office-supplies',
};

interface CategoryCardProps {
  category: Category;
}

export default function CategoryCard({ category }: CategoryCardProps) {
  const navigate = useNavigate();
  const Icon = getCategoryIcon(category.icon);
  const slug = categorySlugMap[category.name] ?? category.name.toLowerCase().replace(/\s+/g, '-');

  return (
    <Card
      sx={{
        height: '100%',
        borderTop: '3px solid',
        borderColor: 'primary.main',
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
      <CardActionArea onClick={() => navigate(`/shop/${slug}`)} sx={{ height: '100%', p: 2 }}>
        <CardContent sx={{ textAlign: 'center' }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              backgroundColor: 'primary.light',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 1.5,
            }}
          >
            <Icon sx={{ fontSize: 28, color: 'white' }} />
          </Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            {category.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {category.itemCount} {category.itemCount === 1 ? 'item' : 'items'}
          </Typography>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
