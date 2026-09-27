import { useEffect, useState } from 'react'
import { ShoppingCart, UserRound } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

export default function Header() {
  const [cartCount, setCartCount] = useState(0)

  const navLinkClass = ({ isActive }) =>
    `text-[17px] font-medium transition-colors ${
      isActive
        ? 'text-red-500'
        : 'text-white hover:text-red-500'
    }`

  useEffect(() => {
    function updateCartCount() {
      try {
        const cart = JSON.parse(
           //MDN,(N/A)
          localStorage.getItem('kzn_cart') || '[]'
        )

        const count = cart.reduce(
          (total, item) =>
            total + Number(item.quantity || 0),
          0
        )

        setCartCount(count)
      } catch {
        setCartCount(0)
      }
    }

    updateCartCount()

    window.addEventListener('cartUpdated', updateCartCount)

    return () => {
      window.removeEventListener(
        'cartUpdated',
        updateCartCount
      )
    }
  }, [])

  return (
    <header className="h-20 bg-black text-white">
      <div className="mx-auto flex h-full max-w-[1780px] items-center px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-600">
            <span className="text-[17px] font-medium text-white">
              KZN
            </span>
          </div>

          <div className="leading-none">
            <div className="text-[22px] font-semibold tracking-tight text-white">
              KZN Fasteners &amp; Fabrics
            </div>

            <div className="mt-1.5 text-[14px] text-gray-400">
              Quality Upholstery Supplies
            </div>
          </div>
        </Link>

        {/* Navigation */}
        <nav className="ml-auto flex items-center gap-7">
          <NavLink to="/" className={navLinkClass}>
            Home
          </NavLink>

          <NavLink to="/products" className={navLinkClass}>
            Products
          </NavLink>

          <NavLink to="/quote" className={navLinkClass}>
            Request Quote
          </NavLink>

          <NavLink to="/track-order" className={navLinkClass}>
            Track Order
          </NavLink>
        </nav>

        {/* Actions */}
        <div className="ml-12 flex items-center gap-6">
          {/* Cart */}
          <Link
  to="/cart"
  aria-label={`Shopping cart${cartCount > 0 ? `, ${cartCount} items` : ''}`}
  className="relative text-white transition-colors hover:text-red-500"
>
  <ShoppingCart size={22} strokeWidth={1.8} />

  {cartCount > 0 && (
    <span className="absolute -right-3 -top-4 flex h-7 min-w-7 items-center justify-center rounded-full bg-red-600 px-1.5 text-sm font-bold text-white">
      {cartCount > 99 ? '99+' : cartCount}
    </span>
  )}
</Link>

          {/* Account */}
          <Link
            to="/profile"
            aria-label="Account"
            className="text-white transition-colors hover:text-red-500"
          >
            <UserRound
              size={21}
              strokeWidth={1.8}
            />
          </Link>
        </div>
      </div>
    </header>
  )
}

// Title: Web Storage API
// Author: MDN
// Date: (N/A)
// Version: 1
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API