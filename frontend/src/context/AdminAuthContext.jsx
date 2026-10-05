// src/context/AdminAuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';

const AdminAuthContext = createContext();

// ⚠️ Change this to match your backend URL
// Same convention as src/api/products.js: VITE_API_URL already includes /api
const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export const AdminAuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true); // Prevents flicker on refresh
  const [error, setError] = useState('');
  const [isLockedOut, setIsLockedOut] = useState(false);
  const [adminUser, setAdminUser] = useState(null);

  // On mount: check if the httpOnly cookie is still valid
  // Replace /api/admin/me with whatever endpoint returns the current admin user
    const checkSession = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/admin/me`, {
          method: 'GET',
          credentials: 'include', // Sends the httpOnly cookie
        });

        if (res.ok) {
          const data = await res.json();
          setAdminUser(data.user);
          setIsAuthenticated(true);
          return true;
        }
        // 401/403: the session has expired or was never there
        setAdminUser(null);
        setIsAuthenticated(false);
        return false;
      } catch {
        // Network hiccup (e.g. the free API waking up): keep the current
        // state rather than logging the admin out
        return null;
      } finally {
        setIsLoading(false);
      }
    };


  useEffect(() => {
    // Async session check — state is only set after the fetch resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    checkSession();
  }, []);

  const login = async (email, password) => {
    setError('');
    setIsLockedOut(false);

    try {
      const res = await fetch(`${API_BASE_URL}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // CRITICAL: receives the httpOnly cookie
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setAdminUser(data.user);
        setIsAuthenticated(true);
        setError('');
        return true;
      }

      // Handle rate limiter (429) — your backend returns this after 5 attempts
      if (res.status === 429) {
        setIsLockedOut(true);
        setError(data.message || 'Too many attempts. Please try again later.');
        return false;
      }

      // Handle 401 — wrong password
      if (res.status === 401) {
        setError(data.message || 'Invalid password. Please try again.');
        return false;
      }

      // Handle 400 — missing password
      setError(data.message || 'Password is required.');
      return false;
    } catch {
      setError('Network error. Please check your connection.');
      return false;
    }
  };

  const logout = async () => {
    try {
      // Optional: if you have a logout endpoint to clear the cookie
      await fetch(`${API_BASE_URL}/admin/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // Ignore errors — we'll clear state anyway
    }
    setAdminUser(null);
    setIsAuthenticated(false);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        error,
        isLockedOut,
        adminUser,
        login,
        logout,
        checkSession
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => useContext(AdminAuthContext);

// References (Sprint 4 updates)
//
// Title: createContext – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/createContext
//
// Title: Using the Fetch API - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
