import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CART_KEY = '@goodbee_cart';
const PROMO_KEY = '@goodbee_promo';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [promoterCode, setPromoterCode] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [savedCart, savedPromo] = await Promise.all([
          AsyncStorage.getItem(CART_KEY),
          AsyncStorage.getItem(PROMO_KEY),
        ]);
        if (savedCart) setItems(JSON.parse(savedCart));
        if (savedPromo) setPromoterCode(savedPromo);
      } catch {
        // Ignore storage read errors
      }
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(CART_KEY, JSON.stringify(items)).catch(() => {});
  }, [items]);

  useEffect(() => {
    AsyncStorage.setItem(PROMO_KEY, promoterCode).catch(() => {});
  }, [promoterCode]);

  const addToCart = (product, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          title: product.title,
          price: Number(product.price),
          volume: product.volume,
          image: product.image,
          quantity,
        },
      ];
    });
  };

  const updateQuantity = (productId, delta) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId) => {
    setItems((prev) => prev.filter((item) => item.id !== productId));
  };

  const clearCart = () => {
    setItems([]);
  };

  const totals = useMemo(() => {
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discount = promoterCode.trim() ? Math.round(subtotal * 0.1) : 0;
    const shipping = subtotal === 0 || subtotal >= 999 ? 0 : 99;
    const total = Math.max(0, subtotal - discount + shipping);
    return { itemCount, subtotal, discount, shipping, total };
  }, [items, promoterCode]);

  return (
    <CartContext.Provider
      value={{
        items,
        promoterCode,
        setPromoterCode,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        ...totals,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
