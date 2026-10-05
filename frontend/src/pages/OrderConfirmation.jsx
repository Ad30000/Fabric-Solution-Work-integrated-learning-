// src/pages/OrderConfirmation.jsx
import { useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import usePageTitle from '../lib/usePageTitle'


export default function OrderConfirmation() {
  usePageTitle('Order Confirmed')
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order');
  const { clearCart } = useCart();

  // Empty the cart once when the customer returns from Yoco
  useEffect(() => {
    clearCart();
  }, [clearCart]);


  return (
    <div className="max-w-2xl mx-auto px-4 py-20 flex flex-col items-center text-center">
      {/* Success Icon */}
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-50 mb-6">
        <CheckCircle className="h-10 w-10 text-green-600" strokeWidth={1.5} />
      </div>

      {/* Heading */}
      <h1 className="text-3xl font-bold text-gray-900 mb-3">
        Thank you, payment received
      </h1>
      <p className="text-gray-500 mb-8 max-w-md">
        Your order has been placed successfully. We&apos;ll send you an email
        confirmation shortly.
      </p>

      {/* Order Number */}
      {orderId && (
        <div className="bg-white border border-gray-200 rounded-lg px-8 py-5 mb-8 w-full max-w-sm">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
            Order Number
          </p>
         <p className="text-2xl font-bold text-gray-900">#ORD-{String(orderId).padStart(5, '0')}</p>        
         </div>
      )}

      <p className="text-sm text-gray-500 mb-4 max-w-md">
        To track your order, use this order number together with the email
        address you entered at checkout.
      </p>

      {/* Info about payment processing */}
      <p className="text-sm text-gray-400 mb-8 max-w-md">
        If your payment is still being confirmed, your order status will update
        automatically within a few moments.
      </p>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Link
          to="/products"
          className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-md transition"
        >
          Continue Shopping
        </Link>
        {orderId && (
          <Link
            to={`/track-order?order=${orderId}`}
            className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold py-3 px-6 rounded-md transition"
          >
            Track Order
          </Link>
        )}
        <Link
          to="/"
          className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold py-3 px-6 rounded-md transition"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}

// References (Sprint 4 updates)
//
// Title: useSearchParams | React Router
// Author: React Router (Remix)
// Date: (N/A)
// Version: react-router-dom 7.18.4
// Availability: https://reactrouter.com/api/hooks/useSearchParams
//
// Title: useEffect – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useEffect
//
// Title: useCallback – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useCallback
//
// Title: You Might Not Need an Effect – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/learn/you-might-not-need-an-effect
