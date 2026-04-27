import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { CatalogItem } from '../services/itemService';

export interface CartEntry {
  item: CatalogItem;
  quantity: number;
}

interface CartContextValue {
  cartItems: CartEntry[];
  totalItems: number;
  addItem: (item: CatalogItem) => void;
  removeItem: (itemId: number) => void;
  updateQty: (itemId: number, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue>({
  cartItems: [],
  totalItems: 0,
  addItem: () => {},
  removeItem: () => {},
  updateQty: () => {},
  clearCart: () => {},
});

export function useCart(): CartContextValue {
  return useContext(CartContext);
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartEntry[]>([]);

  const totalItems = cartItems.reduce((sum, e) => sum + e.quantity, 0);

  const addItem = useCallback((item: CatalogItem) => {
    setCartItems(prev => {
      const existing = prev.find(e => e.item.id === item.id);
      if (existing) {
        return prev.map(e =>
          e.item.id === item.id ? { ...e, quantity: e.quantity + 1 } : e
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  }, []);

  const removeItem = useCallback((itemId: number) => {
    setCartItems(prev => prev.filter(e => e.item.id !== itemId));
  }, []);

  const updateQty = useCallback((itemId: number, quantity: number) => {
    if (quantity < 1) return;
    setCartItems(prev =>
      prev.map(e => (e.item.id === itemId ? { ...e, quantity } : e))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  return (
    <CartContext.Provider value={{ cartItems, totalItems, addItem, removeItem, updateQty, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}
