import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';

export default function Cart() {
  // You would normally check localStorage/state here for items.
  // For now, we assume the cart is empty.
  const isEmpty = true;

  if (isEmpty) {
    return (
      <div className="flex min-h-[calc(100vh-80px)] flex-col items-center justify-center bg-gray-50 px-4 py-12">
        <div className="w-full max-w-md rounded-xl border border-gray-100 bg-white p-10 text-center shadow-sm">
          
          {/* Shopping Bag Icon */}
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gray-100">
            <ShoppingBag className="h-10 w-10 text-gray-400" strokeWidth={1.5} />
          </div>

          {/* Text */}
          <h2 className="mb-2 text-xl font-bold text-gray-900">Your cart is empty</h2>
          <p className="mb-6 text-sm text-gray-500">
            Browse our products and add items to your cart.
          </p>

          {/* Shop Now Button */}
          <Link
            to="/products"
            className="inline-block rounded-md bg-red-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700"
          >
            Shop Now
          </Link>
        </div>
      </div>
    );
  }

  // You can add the logic for when items are in the cart later
  return null;
}