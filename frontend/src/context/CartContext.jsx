// src/context/CartContext.jsx
import React, { createContext, useCallback, useContext, useState, useEffect, useMemo } from 'react';
import { cartKey } from '../lib/cart';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('kzn_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Persist to localStorage whenever our state changes.
  // NOTE: no dispatchEvent here — that would cause an infinite loop
  // now that we listen for the event below.
  useEffect(() => {
    localStorage.setItem('kzn_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  // Listen for external writes to localStorage (from Products / ProductDetail)
  // and sync our state to match. This is what fixes the "cart only updates
  // after refresh" bug.
  useEffect(() => {
    function syncFromStorage() {
      try {
        const saved = JSON.parse(localStorage.getItem('kzn_cart') || '[]');
        setCartItems(saved);
      } catch {
        setCartItems([]);
      }
    }
    window.addEventListener('cartUpdated', syncFromStorage);
    return () => window.removeEventListener('cartUpdated', syncFromStorage);
  }, []);

  // The functions below are wrapped in useCallback so they keep the same
  // identity between renders. Pages call them from useEffect (e.g. the order
  // confirmation page empties the cart); a new function every render made
  // that effect run in an endless loop, freezing the page so links changed
  // the URL but nothing loaded until a refresh.
  const addToCart = useCallback((product) => {
    setCartItems((prev) => {
      const key = cartKey(product);
      const existing = prev.find((item) => cartKey(item) === key);
      if (existing) {
        return prev.map((item) =>
          cartKey(item) === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  }, []);

  // Lines are identified by product + colour (see lib/cart.js cartKey).
  // Quantity is capped at the stock known when the item was added.
  const updateQuantity = useCallback((key, newQuantity) => {
    if (newQuantity < 1) return;
    setCartItems((prev) =>
      prev.map((item) => {
        if (cartKey(item) !== key) return item;
        const stock = Number(item.stock_quantity);
        const quantity = stock > 0 ? Math.min(newQuantity, stock) : newQuantity;
        return { ...item, quantity };
      })
    );
  }, []);

  const removeFromCart = useCallback((key) => {
    setCartItems((prev) => prev.filter((item) => cartKey(item) !== key));
  }, []);

  // Keep the same array when the cart is already empty, so no re-render
  const clearCart = useCallback(
    () => setCartItems((prev) => (prev.length === 0 ? prev : [])),
    []
  );

  const cartTotals = useMemo(() => {
    const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cartItems.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0
    );
    return { totalItems, subtotal, total: subtotal };
  }, [cartItems]);

  const value = useMemo(
    () => ({
      cartItems,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      ...cartTotals,
    }),
    [cartItems, addToCart, updateQuantity, removeFromCart, clearCart, cartTotals]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);

// References (Sprint 4 updates)
//
// Title: createContext – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/createContext
//
// Title: useCallback – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useCallback
//
// Title: useMemo – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useMemo
//
// Title: Window: localStorage property - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
