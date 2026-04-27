import { useEffect, useState } from 'react';
import { Typography, Box, CircularProgress } from '@mui/material';
import CategoryGrid from '../components/CategoryGrid';
import ProductGrid from '../components/ProductGrid';
import { getCategories, getItems, type Category, type CatalogItem } from '../services/itemService';
import { useSearch } from '../hooks/useSearch';
import { useCart } from '../hooks/useCart';
import { useToast } from '../hooks/useToast';
import { useFarmSelection } from '../hooks/useFarmSelection';

export default function ShopHome() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredItems, setFeaturedItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { searchResults, isSearching } = useSearch();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const { farmType, farmSize } = useFarmSelection();

  const handleAddToCart = (item: CatalogItem) => {
    addItem(item);
    showToast('Added to Cart', `${item.name} has been added to your cart.`);
  };

  useEffect(() => {
    Promise.all([getCategories(), getItems(undefined, undefined, farmType, farmSize)])
      .then(([cats, items]) => {
        setCategories(cats);
        setFeaturedItems(items);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [farmType, farmSize]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  // If search results are provided via prop/context, show them instead
  const showingSearch = searchResults !== null;
  const displayItems = showingSearch ? searchResults : featuredItems;

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 700 }} gutterBottom>
        Shop
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Browse categories or search for items.
      </Typography>

      {!showingSearch && (
        <>
          <CategoryGrid categories={categories} />
          <Typography variant="h6" sx={{ fontWeight: 600, mt: 4, mb: 2 }}>
            Featured Items
          </Typography>
        </>
      )}

      {showingSearch && (
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
          {isSearching ? 'Searching...' : `Search Results (${searchResults.length})`}
        </Typography>
      )}

      {isSearching ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress size={32} />
        </Box>
      ) : (
        <ProductGrid items={displayItems} categories={categories} onAddToCart={handleAddToCart} />
      )}
    </Box>
  );
}
