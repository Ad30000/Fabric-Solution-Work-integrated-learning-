import { useState } from 'react'
import {
  LayoutGrid,
  LogOut,
  Menu,
  ShoppingCart,
  UserRound,
  X,
} from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAdminAuth } from '../context/AdminAuthContext'
import { LOGO } from '../lib/siteConfig'


export default function Header() {
  // ✅ Read live count from CartContext — updates instantly on any change
  const { totalItems: cartCount } = useCart()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navLinkClass = ({ isActive }) =>
    `text-[17px] font-medium transition-colors ${
      isActive
        ? 'text-red-500'
        : 'text-white hover:text-red-500'
    }`

  // When an admin opens the store, show a bar with Dashboard / Logout
  const { isAuthenticated: isAdmin, adminUser, logout } = useAdminAuth()
  const navigate = useNavigate()

  const handleAdminLogout = async () => {
    setMobileMenuOpen(false)
    await logout()
    navigate('/', { replace: true })
  }


  const closeMobileMenu = () => {
    setMobileMenuOpen(false)
  }

  return (
    <header className="relative bg-black text-white">
      {/* Sprint 4 accessibility: keyboard users can jump past the navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-black"
      >
        Skip to main content
      </a>

      {isAdmin && (
        <div className="border-b border-gray-800 bg-gray-900 text-sm text-gray-300">
          <div className="mx-auto flex max-w-[1780px] items-center gap-3 px-4 py-2 sm:px-6 lg:px-8">
            <span className="min-w-0 truncate">
              Signed in as admin
              <span className="hidden sm:inline">{adminUser?.email ? ` (${adminUser.email})` : ''}</span>
            </span>
            <Link
              to="/admin/dashboard"
              className="ml-auto flex shrink-0 items-center gap-1.5 font-medium text-white hover:text-red-400"
            >
              <LayoutGrid size={16} aria-hidden="true" />
              Dashboard
            </Link>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="flex shrink-0 items-center gap-1.5 font-medium text-white hover:text-red-400"
            >
              <LogOut size={16} aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto flex min-h-20 max-w-[1780px] items-center px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 sm:gap-3"
          onClick={closeMobileMenu}
        >
          <img
            src={LOGO.src}
            alt=""
            width="206"
            height="184"
            className="h-12 w-auto shrink-0 sm:h-14"
          />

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

          {/* Admin login (or the dashboard when already signed in) */}
          <Link
            to={isAdmin ? '/admin/dashboard' : '/admin/login'}
            aria-label={isAdmin ? 'Admin Dashboard' : 'Admin Login'}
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
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="rounded-md p-1 text-white transition-colors hover:text-red-500 lg:hidden"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <nav aria-label="Mobile navigation" className="border-t border-gray-800 bg-black px-4 pb-4 pt-2 lg:hidden">
          <div className="flex flex-col [&>a]:py-3">
            <NavLink to="/" className={navLinkClass} onClick={closeMobileMenu}>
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

            {isAdmin ? (
              <>
                <NavLink
                  to="/admin/dashboard"
                  className={navLinkClass}
                  onClick={closeMobileMenu}
                >
                  Admin Dashboard
                </NavLink>
                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="py-3 text-left text-[17px] font-medium text-white transition-colors hover:text-red-500"
                >
                  Logout
                </button>
              </>
            ) : (
              <NavLink
                to="/admin/login"
                className={navLinkClass}
                onClick={closeMobileMenu}
              >
                Admin Login
              </NavLink>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}

// References (Sprint 4 updates)
//
// Title: NavLink | React Router
// Author: React Router (Remix)
// Date: (N/A)
// Version: react-router-dom 7.18.4
// Availability: https://reactrouter.com/api/components/NavLink
//
// Title: createContext – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/createContext
//
// Title: Responsive design - Core concepts - Tailwind CSS
// Author: Tailwind Labs Inc.
// Date: (N/A)
// Version: Tailwind CSS 4.3.3
// Availability: https://tailwindcss.com/docs/responsive-design
