// src/components/AdminLayout.jsx
// Shared sidebar + top bar for admin pages (same look as the Sprint 2 pages).
import { Link, NavLink } from 'react-router-dom'
import {
  AlertTriangle,
  Boxes,
  CreditCard,
  FileText,
  LayoutGrid,
  LogOut,
  Package,
  ShoppingCart,
} from 'lucide-react'

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/quotes', label: 'Quotes', icon: FileText },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
]

async function adminLogout() {
  try {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'include' })
  } catch (err) {
    console.error('Logout request failed', err)
  }
  window.location.href = '/admin/login'
}

export default function AdminLayout({ children }) {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-red-50 text-red-600'
        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
    }`

  return (
    <div className="flex min-h-screen bg-[#f9fafb]">
      <aside className="hidden w-64 flex-col border-r border-gray-200 bg-white lg:flex">
        <div className="flex h-20 items-center gap-3 border-b border-gray-100 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
            KZN
          </div>
          <span className="text-lg font-bold text-gray-900">KZN Admin</span>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-6">
          {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={linkClass}>
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-20 items-center justify-end gap-3 border-b border-gray-200 bg-white px-6">
          <Link
            to="/"
            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            View Store
          </Link>
          <button
            type="button"
            onClick={adminLogout}
            className="flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </header>

        {/* Mobile nav (sidebar is hidden below lg) */}
        <nav className="flex gap-2 overflow-x-auto border-b border-gray-200 bg-white px-4 py-2 lg:hidden">
          {ADMIN_NAV.map(({ to, label }) => (
            <NavLink key={to} to={to} className={linkClass}>
              {label}
            </NavLink>
          ))}
        </nav>

        <main className="flex-1 overflow-y-auto p-6 lg:p-8">{children}</main>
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
