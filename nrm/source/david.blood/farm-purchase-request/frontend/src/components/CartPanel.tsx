import { useState } from 'react';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Button,
  Divider,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ShoppingCartCheckoutIcon from '@mui/icons-material/ShoppingCartCheckout';
import RemoveShoppingCartIcon from '@mui/icons-material/RemoveShoppingCart';
import CartItemComponent from './CartItem';
import { useCart } from '../hooks/useCart';
import { useToast } from '../hooks/useToast';
import { submitRequest } from '../services/requestService';

interface CartPanelProps {
  open: boolean;
  onClose: () => void;
}

export default function CartPanel({ open, onClose }: CartPanelProps) {
  const { cartItems, totalItems, updateQty, removeItem, clearCart } = useCart();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (cartItems.length === 0) return;
    setSubmitting(true);
    try {
      await submitRequest(
        cartItems.map(e => ({ itemId: e.item.id, quantity: e.quantity }))
      );
      clearCart();
      onClose();
      showToast('Request Submitted', 'Your purchase request has been submitted successfully.');
    } catch {
      showToast('Submission Failed', 'Unable to submit your request. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        backdrop: {
          sx: { backdropFilter: 'blur(4px)', backgroundColor: 'rgba(0,0,0,0.3)' },
        },
        paper: {
          sx: { width: { xs: '100%', sm: 400 } },
        },
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Shopping Cart
          </Typography>
          <IconButton onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Box>

        <Divider />

        {/* Items */}
        <Box sx={{ flex: 1, overflow: 'auto' }}>
          {cartItems.length === 0 ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'text.secondary' }}>
              <RemoveShoppingCartIcon sx={{ fontSize: 48, mb: 1, opacity: 0.5 }} />
              <Typography>Your cart is empty</Typography>
            </Box>
          ) : (
            cartItems.map(entry => (
              <CartItemComponent
                key={entry.item.id}
                entry={entry}
                onUpdateQty={updateQty}
                onRemove={removeItem}
              />
            ))
          )}
        </Box>

        {/* Footer */}
        {cartItems.length > 0 && (
          <>
            <Divider />
            <Box sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                  Total Items
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 700 }}>
                  {totalItems}
                </Typography>
              </Box>
              <Button
                variant="contained"
                fullWidth
                size="large"
                startIcon={<ShoppingCartCheckoutIcon />}
                onClick={handleSubmit}
                disabled={submitting}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                {submitting ? 'Submitting...' : 'Submit Request'}
              </Button>
            </Box>
          </>
        )}
      </Box>
    </Drawer>
  );
}
