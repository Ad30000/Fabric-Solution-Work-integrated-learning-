// src/context/CartContext.jsx
import React, { createContext, useCallback, useContext, useState, useEffect, useMemo } from 'react';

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
      const existing = prev.find((item) => item.product_id === product.product_id);
      if (existing) {
        return prev.map((item) =>
          item.product_id === product.product_id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  }, []);

  const updateQuantity = useCallback((id, newQuantity) => {
    if (newQuantity < 1) return;
    setCartItems((prev) =>
      prev.map((item) =>
        item.product_id === id ? { ...item, quantity: newQuantity } : item
      )
    );
  }, []);

  const removeFromCart = useCallback((id) => {
    setCartItems((prev) => prev.filter((item) => item.product_id !== id));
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