// src/components/AdminLayout.jsx
// Shared sidebar + top bar for every admin page. On phones and tablets the
// sidebar becomes a slide-out menu opened from the hamburger button.
import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Boxes,
  CreditCard,
  FileText,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  ShoppingCart,
  Store,
  X,
} from 'lucide-react'
import { useAdminAuth } from '../context/AdminAuthContext'
import { LOGO } from '../lib/siteConfig'

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/quotes', label: 'Quotes', icon: FileText },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/privacy', label: 'Privacy requests', icon: ShieldCheck },
]

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-red-50 text-red-600'
      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
  }`

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <img src={LOGO.src} alt="" width="206" height="184" className="h-10 w-auto rounded-md" />
      <span className="text-lg font-bold text-gray-900">KZN Admin</span>
    </div>
  )
}

function NavLinks({ onNavigate }) {
  return ADMIN_NAV.map(({ to, label, icon: Icon }) => (
    <NavLink key={to} to={to} className={linkClass} onClick={onNavigate}>
      <Icon className="h-5 w-5" aria-hidden="true" />
      {label}
    </NavLink>
  ))
}

// Logs out through AdminAuthContext so the store header updates too
function useAdminLogout() {
  const auth = useAdminAuth()
  const navigate = useNavigate()
  return async () => {
    if (auth?.logout) {
      await auth.logout()
    } else {
      try {
        await fetch('/api/admin/logout', { method: 'POST', credentials: 'include' })
      } catch (err) {
        console.error('Logout request failed', err)
      }
    }
    navigate('/admin/login', { replace: true })
  }
}

// How often to renew the session while the admin is actively working, and
// how recent "active" has to be (so an idle tab still times out after 1 hour)
const RENEW_EVERY_MS = 5 * 60 * 1000
const ACTIVE_WITHIN_MS = 10 * 60 * 1000

// Renews the admin session while the admin is using the page, and re-checks
// it when they come back to the tab
function useKeepSessionAlive(auth) {
  const checkSession = auth?.checkSession
  useEffect(() => {
    if (!checkSession) return undefined
    let lastActive = Date.now()
    const markActive = () => {
      lastActive = Date.now()
    }
    const onReturn = () => {
      if (document.visibilityState === 'visible') checkSession()
    }
    const timer = window.setInterval(() => {
      if (Date.now() - lastActive < ACTIVE_WITHIN_MS) checkSession()
    }, RENEW_EVERY_MS)

    const activity = ['pointerdown', 'keydown']
    activity.forEach((type) => window.addEventListener(type, markActive))
    document.addEventListener('visibilitychange', onReturn)
    return () => {
      window.clearInterval(timer)
      activity.forEach((type) => window.removeEventListener(type, markActive))
      document.removeEventListener('visibilitychange', onReturn)
    }
    // checkSession is recreated by the provider on every render; the latest
    // one is fine to keep using
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(checkSession)])
}

export default function AdminLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const logout = useAdminLogout()
  const auth = useAdminAuth()
  const location = useLocation()
  const adminEmail = auth?.adminUser?.email
  const closeMenu = () => setMenuOpen(false)

  useKeepSessionAlive(auth)

  // While the mobile menu is open: Escape closes it and the page behind
  // doesn't scroll
  useEffect(() => {
    if (!menuOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const buttonClass =
    'flex items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 sm:px-4'

  // Not signed in (or the session ran out): go to login, then come back here
  if (auth && !auth.isLoading && !auth.isAuthenticated) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location.pathname + location.search, expired: true }}
      />
    )
  }

  return (
    <div className="flex min-h-screen bg-[#f9fafb]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-gray-200 bg-white lg:flex">
        <div className="flex h-20 items-center border-b border-gray-100 px-6">
          <Brand />
        </div>
        <nav aria-label="Admin" className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
          <NavLinks />
        </nav>
      </aside>

      {/* Mobile slide-out menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" aria-hidden="true" onClick={closeMenu} />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-gray-100 px-4">
              <Brand />
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Close admin menu"
                className="rounded-md p-2 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Admin" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              <NavLinks onNavigate={closeMenu} />
            </nav>
            <div className="space-y-2 border-t border-gray-100 p-4">
              {adminEmail && <p className="truncate text-xs text-gray-500">Signed in as {adminEmail}</p>}
              <Link to="/" onClick={closeMenu} className={`${buttonClass} w-full justify-center`}>
                <Store className="h-4 w-4" />
                View Store
              </Link>
              <button type="button" onClick={logout} className={`${buttonClass} w-full justify-center`}>
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-gray-200 bg-white px-4 sm:px-6 lg:h-20">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open admin menu"
            aria-expanded={menuOpen}
            className="rounded-md p-2 text-gray-700 hover:bg-gray-100 lg:hidden"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="lg:hidden">
            <Brand />
          </div>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {adminEmail && (
              <span className="hidden max-w-[220px] truncate text-sm text-gray-500 xl:block">
                {adminEmail}
              </span>
            )}
            <Link to="/" className={buttonClass} aria-label="View Store">
              <Store className="h-4 w-4" />
              <span className="hidden sm:inline">View Store</span>
            </Link>
            <button type="button" onClick={logout} className={buttonClass} aria-label="Logout">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}

// Small shared UI bits used by the Sprint 3 admin pages
export function Notice({ notice, onClose }) {
  if (!notice) return null
  const tone =
    notice.type === 'error'
      ? 'border-red-200 bg-red-50 text-red-700'
      : 'border-green-200 bg-green-50 text-green-800'
  return (
    <div
      role={notice.type === 'error' ? 'alert' : 'status'}
      className={`mb-4 flex items-start justify-between gap-3 rounded-md border p-3 text-sm ${tone}`}
    >
      <span className="flex items-center gap-2">
        {notice.type === 'error' && <AlertTriangle className="h-4 w-4" />}
        {notice.text}
      </span>
      {onClose && (
        <button type="button" onClick={onClose} className="text-xs underline">
          Dismiss
        </button>
      )}
    </div>
  )
}

export function Modal({ title, onClose, children, wide = false }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[85vh] w-full overflow-y-auto rounded-lg bg-white p-6 shadow-xl ${
          wide ? 'max-w-2xl' : 'max-w-md'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-lg font-semibold text-gray-900">{title}</h2>
        {children}
      </div>
    </div>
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
// Title: useState – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useState
//
// Title: useEffect – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useEffect
//
// Title: Dialog (Modal) Pattern | APG | WAI | W3C
// Author: W3C Web Accessibility Initiative
// Date: (N/A)
// Version: (N/A)
// Availability: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
//
// Title: Responsive design - Core concepts - Tailwind CSS
// Author: Tailwind Labs Inc.
// Date: (N/A)
// Version: Tailwind CSS 4.3.3
// Availability: https://tailwindcss.com/docs/responsive-design
