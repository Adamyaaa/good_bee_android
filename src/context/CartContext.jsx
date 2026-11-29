import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoodBeeMobileApi } from '../services/api';

const CART_KEY = '@goodbee_cart';
const PROMO_KEY = '@goodbee_promo';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [promoterCode, setPromoterCode] = useState('');
  const [coupons, setCoupons] = useState([
    { code: 'BOTANICAL10', discountPct: 10, minOrder: 500, active: true, description: '10% off on orders above ₹500' },
    { code: 'PUREBEE15', discountPct: 15, minOrder: 1500, active: true, description: '15% off on orders above ₹1500' },
  ]);
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(999);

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

    GoodBeeMobileApi.getPublicConfig()
      .then((cfg) => {
        if (Array.isArray(cfg?.site?.coupons) && cfg.site.coupons.length > 0) {
          setCoupons(cfg.site.coupons);
        }
        if (cfg?.site?.freeDeliveryThreshold) {
          setFreeDeliveryThreshold(Number(cfg.site.freeDeliveryThreshold) || 999);
        }
      })
      .catch(() => {});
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
    const code = promoterCode.trim().toUpperCase();
    let discount = 0;
    let promoNotice = '';

    if (code) {
      const matchedCoupon = coupons.find((c) => c.active && String(c.code).toUpperCase() === code);
      if (matchedCoupon) {
        const minOrd = Number(matchedCoupon.minOrder || 0);
        if (subtotal >= minOrd) {
          discount = Math.round(subtotal * (Number(matchedCoupon.discountPct || 0) / 100));
          promoNotice = `Applied ${code} (${matchedCoupon.discountPct}% off)`;
        } else {
          promoNotice = `Add ₹${minOrd - subtotal} more to unlock ${code}`;
        }
      } else {
        discount = Math.round(subtotal * 0.1);
        promoNotice = `Applied referral code ${code} (10% off)`;
      }
    }

    const shipping = subtotal === 0 || subtotal >= freeDeliveryThreshold ? 0 : 99;
    const total = Math.max(0, subtotal - discount + shipping);
    return { itemCount, subtotal, discount, shipping, total, promoNotice };
  }, [items, promoterCode, coupons, freeDeliveryThreshold]);

  return (
    <CartContext.Provider
      value={{
        items,
        promoterCode,
        setPromoterCode,
        coupons,
        freeDeliveryThreshold,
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
