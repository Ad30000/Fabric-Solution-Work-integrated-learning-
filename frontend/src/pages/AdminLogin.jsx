import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import usePageTitle from '../lib/usePageTitle'
import { useAdminAuth } from '../context/AdminAuthContext'
import { LOGO } from '../lib/siteConfig'

const AdminLogin = () => {
  usePageTitle('Admin Login')
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLockedOut, setIsLockedOut] = useState(false);
  const navigate = useNavigate();
  const auth = useAdminAuth();
  const location = useLocation();
  // Sent here because the session expired: return to that page after login
  const returnTo =
    typeof location.state?.from === 'string' && location.state.from.startsWith('/admin/')
      ? location.state.from
      : '/admin/dashboard';
  const expired = Boolean(location.state?.expired);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLockedOut(false);

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await response.json();

      if (response.ok) {
        // Tell the rest of the site (store header, admin pages) we're signed in
        await auth?.checkSession?.();
        navigate(returnTo, { replace: true });
      } else if (response.status === 429) {
        setIsLockedOut(true);
        setError('Too many failed attempts. Please try again later.');
      } else {
        setError(data.message || 'Invalid email or password');
      }
    } catch {
      setError('Network error. Please try again.');
    }
  };

  // Already signed in (e.g. coming back from "View Store"): skip the form
  if (auth?.isAuthenticated && !auth?.isLoading) {
    return <Navigate to={returnTo} replace />;
  }

  return (
    // Gray background container
    <div className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-[#f9fafb] px-4 py-12">
      {/* White Card */}
      <div className="w-full max-w-md rounded-xl border border-gray-100 bg-white p-8 shadow-sm">
        
        {/* Logo */}
        <img
          src={LOGO.src}
          alt={LOGO.alt}
          width="206"
          height="184"
          className="mx-auto mb-6 h-24 w-auto rounded-lg"
        />

        {/* Title */}
        <h2 className="mb-1 text-center text-2xl font-bold text-gray-900">Admin Login</h2>
        <p className="mb-6 text-center text-sm text-gray-500">KZN Fasteners & Fabrics</p>

        {expired && !error && (
          <div role="status" className="mb-4 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
            Your admin session has ended. Please log in again to continue.
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="admin-email" className="mb-2 block text-sm font-medium text-gray-700">Email</label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              disabled={isLockedOut}
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 disabled:bg-gray-100"
            />
          </div>

          <div className="mb-4">
            <label htmlFor="admin-password" className="mb-2 block text-sm font-medium text-gray-700">Password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              disabled={isLockedOut}
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 disabled:bg-gray-100"
            />
          </div>

          {/* Error Message */}
          {error && (
            <div role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-600 border border-red-100">
              {error}
            </div>
          )}

          {/* Login Button */}
          <button 
            type="submit" 
            disabled={isLockedOut} 
            className="w-full rounded-md bg-red-600 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 disabled:bg-red-300"
          >
            Login
          </button>
        </form>

      
      </div>
    </div>
  );
};

export default AdminLogin;

// References (Sprint 4 updates)
//
// Title: Navigate | React Router
// Author: React Router (Remix)
// Date: (N/A)
// Version: react-router-dom 7.18.4
// Availability: https://reactrouter.com/api/components/Navigate
//
// Title: Using the Fetch API - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
