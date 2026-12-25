import { createContext, useContext, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [items, setItems] = useState(() => {
    try {
      const raw = sessionStorage.getItem('canteen_cart');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const { data: settings } = useQuery({
    queryKey: ['system-settings'],
    queryFn: async () => {
      const res = await api.get('/settings');
      return res.data.data;
    },
    staleTime: 60000,
  });

  const gstRate = settings?.gstRate ?? 5;

  useEffect(() => {
    try {
      sessionStorage.setItem('canteen_cart', JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addItem = (foodItem, quantity = 1) => {
    const lineId = foodItem.cartKey || foodItem.id;
    const foodItemId = foodItem.foodItemId || foodItem.id;
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id === lineId);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + quantity };
        return updated;
      }
      return [
        ...prev,
        {
          id: lineId,
          foodItemId,
          foodCode: foodItem.foodCode,
          name: foodItem.name,
          price: Number(foodItem.price),
          imageUrl: foodItem.imageUrl,
          categoryName: foodItem.category?.name || foodItem.categoryName || 'General',
          stationName: foodItem.station?.name || foodItem.stationName || 'Kitchen',
          isCustomized: Boolean(foodItem.isCustomized || foodItem.customization),
          customization: foodItem.customization || null,
          quantity,
        },
      ];
    });
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const updateQuantity = (id, quantity) => {
    const qty = Number(quantity);
    if (qty <= 0) {
      removeItem(id);
      return;
    }
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: Math.min(100, qty) } : i)));
  };

  const clearCart = () => setItems([]);

  const subtotal = Number(
    items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0).toFixed(2)
  );
  const gstAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
  const grandTotal = Number((subtotal + gstAmount).toFixed(2));
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        subtotal,
        gstRate,
        gstAmount,
        grandTotal,
        totalCount,
        settings,
        drawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
