import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, PriceListItem, Product } from '../types';

const STORAGE_KEY = 'hbe_cart_v1';

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  isOpen: boolean;
  lastAddedLabel: string | null;
  openCart: () => void;
  closeCart: () => void;
  addProduct: (product: Product, qty?: number) => void;
  addPriceListItem: (item: PriceListItem, qty?: number) => void;
  updateQuantity: (key: string, qty: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i) =>
        i &&
        typeof i.key === 'string' &&
        typeof i.id === 'string' &&
        (i.source === 'product' || i.source === 'pricelist') &&
        typeof i.name === 'string' &&
        typeof i.unitPrice === 'number' &&
        typeof i.quantity === 'number' &&
        i.quantity > 0
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => readInitialCart());
  const [isOpen, setIsOpen] = useState(false);
  const [lastAddedLabel, setLastAddedLabel] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota failures
    }
  }, [items]);

  const showFeedback = useCallback((label: string) => {
    setLastAddedLabel(label);
    window.setTimeout(() => {
      setLastAddedLabel((curr) => (curr === label ? null : curr));
    }, 2000);
  }, []);

  const addProduct = useCallback(
    (product: Product, qty = 1) => {
      const key = `product:${product.id}`;
      setItems((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + qty, unitPrice: product.price } : i));
        }
        return [
          ...prev,
          {
            key,
            id: product.id,
            source: 'product',
            name: product.name,
            unitPrice: product.price,
            unit: product.priceUnit,
            image: product.image,
            quantity: qty,
            isStartingPrice: product.isStartingPrice,
          },
        ];
      });
      showFeedback(`${product.name} added to cart`);
    },
    [showFeedback]
  );

  const addPriceListItem = useCallback(
    (item: PriceListItem, qty = 1) => {
      const key = `pricelist:${item.id}`;
      setItems((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + qty, unitPrice: item.amount } : i));
        }
        return [
          ...prev,
          {
            key,
            id: item.id,
            source: 'pricelist',
            name: item.displayName,
            unitPrice: item.amount,
            unit: item.unit,
            quantity: qty,
            isStartingPrice: item.isStartingPrice,
          },
        ];
      });
      showFeedback(`${item.displayName} added to cart`);
    },
    [showFeedback]
  );

  const updateQuantity = useCallback((key: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, quantity: Math.min(qty, 1_000_000) } : i)));
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => {
    const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = Number(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0).toFixed(2));
    return {
      items,
      totalCount,
      subtotal,
      isOpen,
      lastAddedLabel,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addProduct,
      addPriceListItem,
      updateQuantity,
      removeItem,
      clearCart,
    };
  }, [items, isOpen, lastAddedLabel, addProduct, addPriceListItem, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
