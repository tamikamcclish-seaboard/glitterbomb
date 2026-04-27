import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Typography, Box, CircularProgress, Breadcrumbs, Link as MuiLink } from '@mui/material';
import ProductGrid from '../components/ProductGrid';
import { getCategories, getItems, type Category, type CatalogItem } from '../services/itemService';
import { useCart } from '../hooks/useCart';
import { useToast } from '../hooks/useToast';
import { useFarmSelection } from '../hooks/useFarmSelection';

const slugToName: Record<string, string> = {
  'farm-supplies': 'Farm Supplies',
  'equipment-parts': 'Equipment & Parts',
  'feed-nutrition': 'Feed & Nutrition',
  'chemicals-treatments': 'Chemicals & Treatments',
  'ppe-safety': 'PPE & Safety',
  'maintenance-repair': 'Maintenance & Repair',
  'office-supplies': 'Office Supplies',
};

export default function CategoryView() {
  const { category } = useParams<{ category: string }>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { addItem } = useCart();
  const { showToast } = useToast();
  const { farmType, farmSize } = useFarmSelection();

  const handleAddToCart = (item: CatalogItem) => {
    addItem(item);
    showToast('Added to Cart', `${item.name} has been added to your cart.`);
  };

  const categoryName = slugToName[category ?? ''] ?? category ?? '';

  useEffect(() => {
    setLoading(true);
    getCategories().then(cats => {
      setCategories(cats);
      const match = cats.find(c => c.name === categoryName);
      if (match) {
        return getItems(match.id, undefined, farmType, farmSize).then(setItems);
      }
      setItems([]);
    })
    .finally(() => setLoading(false));
  }, [category, categoryName, farmType, farmSize]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 2 }}>
        <MuiLink component={Link} to="/shop" underline="hover" color="inherit">
          Shop
        </MuiLink>
        <Typography color="text.primary">{categoryName}</Typography>
      </Breadcrumbs>

      <Typography variant="h5" sx={{ fontWeight: 700 }} gutterBottom>
        {categoryName}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {items.length} {items.length === 1 ? 'item' : 'items'} in this category
      </Typography>

      <ProductGrid items={items} categories={categories} onAddToCart={handleAddToCart} />
    </Box>
  );
}
