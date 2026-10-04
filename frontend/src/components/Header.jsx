import { useEffect, useState } from 'react'
import {
  Menu,
  ShoppingCart,
  UserRound,
  X,
} from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

export default function Header() {
  const [cartCount, setCartCount] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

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

  const closeMobileMenu = () => {
    setMobileMenuOpen(false)
  }

  return (
    <header className="relative bg-black text-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-black"
      >Skip to main content</a>

      <div className="mx-auto flex min-h-20 max-w-[1780px] items-center px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 sm:gap-3"
          onClick={closeMobileMenu}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600 sm:h-12 sm:w-12">
            <span className="text-sm font-medium text-white sm:text-[17px]">
              KZN
            </span>
          </div>

          <div className="min-w-0 leading-none">
            <div className="truncate text-base font-semibold tracking-tight text-white sm:text-[22px]">
              KZN Fasteners &amp; Fabrics
            </div>

            <div className="mt-1 hidden text-[14px] text-gray-400 sm:block">
              Quality Upholstery Supplies
            </div>
          </div>
          
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Primary navigation" className="ml-auto hidden items-center gap-7 lg:flex">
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
        <div className="ml-auto flex items-center gap-4 lg:ml-12 lg:gap-6">
          {/* Cart */}
          <Link
            to="/cart"
            aria-label={`Shopping cart${
              cartCount > 0 ? `, ${cartCount} items` : '...'
            }`}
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
            className="hidden text-white transition-colors hover:text-red-500 sm:block"
          >
            <UserRound size={21} strokeWidth={1.8} />
          </Link>

          {/* Mobile menu button */}
          <button
            type="button"
            aria-label={
              mobileMenuOpen
                ? 'Close navigation menu'
                : 'Open navigation menu'
            }
            aria-expanded={mobileMenuOpen}
            onClick={() =>
              setMobileMenuOpen((open) => !open)
            }
            className="rounded-md p-1 text-white transition-colors hover:text-red-500 lg:hidden"
          >
            {mobileMenuOpen ? (
              <X size={24} />
            ) : (
              <Menu size={24} />
            )}
          </button>
        </div>
        </div>
      

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <nav aria-label="Mobile navigation" className="border-t border-gray-800 bg-black px-4 pb-4 pt-2 lg:hidden">
          <div className="flex flex-col">
            <NavLink
              to="/"
              className={navLinkClass}
              onClick={closeMobileMenu}
            >
              Home
            </NavLink>

            <NavLink
              to="/products"
              className={navLinkClass}
              onClick={closeMobileMenu}
            >
              Products
            </NavLink>

            <NavLink
              to="/quote"
              className={navLinkClass}
              onClick={closeMobileMenu}
            >
              Request Quote
            </NavLink>

            <NavLink
              to="/track-order"
              className={navLinkClass}
              onClick={closeMobileMenu}
            >
              Track Order
            </NavLink>

            <NavLink
              to="/profile"
              className={navLinkClass}
              onClick={closeMobileMenu}
            >
              Account
            </NavLink>
          </div>
       
        </nav>
      )}
    </header>
  )
}

// Title: Web Storage API
// Author: MDN
// Date: (N/A)
// Version: 1
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API