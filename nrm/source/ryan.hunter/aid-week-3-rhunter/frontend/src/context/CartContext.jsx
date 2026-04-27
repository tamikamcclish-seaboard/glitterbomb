import { createContext, useContext, useState } from 'react';

const CartContext = createContext();

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);

  const addToCart = (supply, quantity = 1) => {
    setCart(prev => {
      const existing = prev.find(item => item.supplyItemId === supply.id);
      if (existing) {
        return prev.map(item =>
          item.supplyItemId === supply.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, {
        supplyItemId: supply.id,
        name: supply.name,
        unit: supply.unit,
        pricePerUnit: supply.pricePerUnit,
        quantity
      }];
    });
  };

  const removeFromCart = (supplyItemId) => {
    setCart(prev => prev.filter(item => item.supplyItemId !== supplyItemId));
  };

  const updateQuantity = (supplyItemId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(supplyItemId);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.supplyItemId === supplyItemId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => setCart([]);

  const cartTotal = cart.reduce((sum, item) => sum + item.quantity * item.pricePerUnit, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, cartTotal }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
