import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import usePageTitle from '../lib/usePageTitle'

const AdminLogin = () => {
  usePageTitle('Admin Login')
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLockedOut, setIsLockedOut] = useState(false);
  const navigate = useNavigate();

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
        navigate('/admin/dashboard');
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

  return (
    // Gray background container
    <div className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-[#f9fafb] px-4 py-12">
      {/* White Card */}
      <div className="w-full max-w-md rounded-xl border border-gray-100 bg-white p-8 shadow-sm">
        
        {/* Lock Icon Circle */}
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
          <svg className="h-8 w-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>

        {/* Title */}
        <h2 className="mb-1 text-center text-2xl font-bold text-gray-900">Admin Login</h2>
        <p className="mb-6 text-center text-sm text-gray-500">KZN Fasteners & Fabrics</p>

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