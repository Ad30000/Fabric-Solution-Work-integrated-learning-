import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import ColourDot from '../components/ColourDot';
import { useCart } from '../context/CartContext';
import usePageTitle from '../lib/usePageTitle'
import { cartKey } from '../lib/cart'

export default function CartPage() {
  usePageTitle('Shopping Cart')
  const { cartItems, updateQuantity, removeFromCart, clearCart, subtotal, totalItems } = useCart();
  const navigate = useNavigate();
  // ==================
  // EMPTY CART VIEW
  // ==================
  if (cartItems.length === 0) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-20 flex flex-col items-center justify-center">
        <div className="mb-6 text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-3">Your cart is empty</h2>
        <p className="text-gray-500 text-center mb-8 max-w-md">
          Browse our products and add items to your cart
        </p>
        <Link to="/products" className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-8 rounded-md transition-colors">
          Shop Now
        </Link>
      </div>
    );
  }

  // ==================
  // FILLED CART VIEW
  // ==================
  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {/* Header row */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-bold text-gray-900">Shopping Cart</h1>
        <button
          onClick={clearCart}
          className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ===================== */}
        {/* CART ITEMS LIST       */}
        {/* ===================== */}
        <div className="lg:col-span-2 space-y-4">
          {cartItems.map((item) => {
            const lineTotal = Number(item.price) * item.quantity;
            const image = item.image_url || item.image;

            return (
              <div
                key={cartKey(item)}
                className="grid grid-cols-[100px_1fr_auto] gap-4 p-4 bg-white border border-gray-200 rounded-lg items-center"
              >
                {/* Image */}
                <img
                  src={image || 'https://via.placeholder.com/100'}
                  alt={item.name}
                  className="w-[100px] h-[100px] object-cover rounded-md bg-gray-100"
                />

                {/* Info */}
                <div className="min-w-0">
                  <h3 className="font-semibold text-gray-900 text-lg truncate">
                    {item.name}
                  </h3>
                  {item.color_name && (
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-gray-700">
                      <ColourDot hex={item.color_hex} />
                      Colour: {item.color_name}
                    </p>
                  )}
                  <p className="text-sm text-gray-500 capitalize">
                    {item.category || 'Product'}
                  </p>
                </div>

                {/* Right side: price + controls */}
                <div className="flex flex-col items-end gap-2">
                  <div className="text-right">
                    <p className="font-bold text-red-600 text-lg">
                      R{lineTotal.toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-400">
                      {item.original_price ? (
                        <span className="mr-1 line-through">R{Number(item.original_price).toFixed(2)}</span>
                      ) : null}
                      R{Number(item.price).toFixed(2)} each
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Quantity Controls */}
                    <div className="flex items-center bg-gray-100 rounded-md">
                      <button
                        onClick={() => updateQuantity(cartKey(item), item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="w-9 h-9 text-gray-700 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-l-md font-medium"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="w-12 h-9 flex items-center justify-center text-sm font-medium text-gray-900 bg-white border-y border-gray-200">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(cartKey(item), item.quantity + 1)}
                        disabled={Number(item.stock_quantity) > 0 && item.quantity >= Number(item.stock_quantity)}
                        className="w-9 h-9 text-gray-700 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-r-md font-medium"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    {/* Remove button */}
                    <button
                      onClick={() => removeFromCart(cartKey(item))}
                      className="flex items-center gap-1.5 text-sm font-medium text-red-500 hover:text-red-700"
                    >
                      <Trash2 size={16} />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ===================== */}
        {/* ORDER SUMMARY         */}
        {/* ===================== */}
        <div className="lg:col-span-1">
          <div className="bg-white border border-gray-200 rounded-lg p-6 sticky top-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Order Summary</h2>

            <div className="space-y-3 pb-6 border-b border-gray-200">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>R{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Items</span>
                <span>{totalItems}</span>
              </div>
            </div>

            <div className="flex justify-between items-center py-6">
              <span className="text-lg font-bold text-gray-900">Total</span>
              <span className="text-2xl font-bold text-red-600">
                R{subtotal.toFixed(2)}
              </span>
            </div>

            <div className="space-y-3">
              <button  onClick={() => navigate('/checkout')}
                      className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-md transition">
                Proceed to Checkout
              </button>
              <button
                onClick={() => navigate('/quote')}
                className="w-full border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold py-3 rounded-md transition">
                Request a Quote Instead
              </button>
              <Link
                to="/products"
                className="block w-full text-center text-sm font-medium text-gray-700 hover:text-gray-900 pt-3"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}