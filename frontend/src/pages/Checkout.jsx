// src/pages/Checkout.jsx
import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CreditCard } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { apiFetch } from '../lib/api';
import ConsentCheckbox from '../components/ConsentCheckbox';
import { trackEvent } from '../lib/analytics';
import usePageTitle from '../lib/usePageTitle'
import { cartKey } from '../lib/cart'

export default function Checkout() {
  usePageTitle('Checkout')
  const { cartItems, subtotal } = useCart();
  const [searchParams] = useSearchParams();

  // ✅ Read ?status=cancelled or ?status=failed from the URL
  const status = searchParams.get('status');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
  });

  // POPIA: personal information is only submitted with explicit consent
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!consent) return; // the browser also blocks submit (required checkbox)
    if (submitting) return; // stops double-clicks creating two orders

    setSubmitting(true);
    setError('');
    try {
      const orderPayload = {
        items: cartItems.map((item) => ({
          product_id: item.product_id ?? item.id,
          ...(item.variant_id ? { variant_id: item.variant_id } : {}),
          quantity: item.quantity,
        })),
        delivery_address: form.address,
        popia_consent: consent, // POPIA: recorded with the order on the server
        customer: {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
        },
      };

      trackEvent('begin_checkout', {
        currency: 'ZAR',
        value: Number(subtotal.toFixed(2)),
        items: cartItems.map((item) => ({
          item_id: String(item.product_id),
          item_name: item.name,
          ...(item.color_name ? { item_variant: item.color_name } : {}),
          quantity: item.quantity,
        })),
      });

      const res = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify(orderPayload),
      });

      if (!res.redirectUrl) {
        throw new Error('Payment could not be started. Please try again.');
      }
      // Leave the button disabled while the browser goes to Yoco
      window.location.href = res.redirectUrl;
    } catch (err) {
      console.error(err);
      setError(err.message || 'Something went wrong placing your order.');
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-4 py-3 bg-gray-100 border border-transparent rounded-md text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition';



  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-4xl font-bold text-gray-900 mb-8">Checkout</h1>

      {/* ✅ Status banners — appear above everything else when present */}
      {status === 'cancelled' && (
        <div className="mb-6 bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-md p-4 text-sm">
          Payment was cancelled. Your order is still pending.
        </div>
      )}
      {status === 'failed' && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-800 rounded-md p-4 text-sm">
          Payment failed. Please try again or use a different payment method.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: FORM */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Information */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">
              Customer Information
            </h2>

            <form id="checkout-form" onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="John Doe"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="john@example.com"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+27 72 000 0000"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Delivery Address <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="123 Main Street, City, Province, Postal Code"
                  required
                  rows={3}
                  className={`${inputClass} resize-none`}
                />
              </div>

              <ConsentCheckbox
                id="checkout-consent"
                checked={consent}
                onChange={setConsent}
                required
              />
            </form>
          </div>

          {/* Payment Method */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
              <CreditCard size={20} /> Payment Method
            </h2>

            <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-4">
              <p className="text-sm text-blue-800">
                You will be redirected to our secure payment gateway (Yoco) to
                complete your payment.
              </p>
            </div>

            <p className="text-sm text-gray-500">
              We accept all major credit cards, debit cards, and instant EFT payments.
            </p>
          </div>

          {error && (
            <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-md p-4 text-sm">
              {error}
            </div>
          )}

          {/* Pay Now button */}
          <button
            type="submit"
            form="checkout-form"
            disabled={submitting || cartItems.length === 0}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-md transition text-base disabled:opacity-60"
          >
            {submitting ? 'Redirecting to Yoco...' : 'Pay Now'}
          </button>
        </div>

        {/* RIGHT COLUMN: ORDER SUMMARY */}
        <div className="lg:col-span-1">
          <div className="bg-white border border-gray-200 rounded-lg p-6 sticky top-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-5">
              Order Summary
            </h2>

            <div className="space-y-4 pb-5 border-b border-gray-200">
              {cartItems.map((item) => {
                const image = item.image_url || item.image;
                const lineTotal = Number(item.price) * item.quantity;

                return (
                  <div key={cartKey(item)} className="flex items-center gap-3">
                    <img
                      src={image || 'https://via.placeholder.com/60'}
                      alt={item.name}
                      className="w-14 h-14 object-cover rounded-md bg-gray-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {item.color_name ? `${item.color_name} · ` : ''}Qty: {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                      R{lineTotal.toFixed(2)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="space-y-3 py-5 border-b border-gray-200">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal</span>
                <span>R{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>Delivery</span>
                <span className="text-green-600 font-medium">
                  Calculated at dispatch
                </span>
              </div>
            </div>

            <div className="flex justify-between items-center pt-5">
              <span className="text-lg font-bold text-gray-900">Total</span>
              <span className="text-2xl font-bold text-red-600">
                R{subtotal.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// References (Sprint 4 updates)
//
// Title: Recommended events
// Author: Google
// Date: (N/A)
// Version: Google Analytics 4
// Availability: https://developers.google.com/analytics/devguides/collection/ga4/reference/events
//
// Title: useState – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useState
//
// Title: Protection of Personal Information Act 4 of 2013
// Author: Republic of South Africa
// Date: 2013
// Version: Act 4 of 2013
// Availability: https://www.gov.za/documents/protection-personal-information-act
