// src/pages/AdminOrders.jsx
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye } from 'lucide-react'

const API_BASE_URL = ''

const DISPLAY_STATUSES = [
  'All Orders',
  'Pending',
  'Paid',
  'Shipped',
  'Out for Delivery',
  'Ready',
  'Delivered',
  'Collected',
  'Failed',
]

// Must match backend/src/services/orderStatus.cjs (Sprint 3 tracking rules):
// Pending → Paid → Shipped → Out for Delivery → Delivered
//                          → Ready (collection) → Collected
const ALLOWED_TRANSITIONS = {
  Pending: ['Paid', 'Failed'],
  Paid: ['Shipped'],
  Shipped: ['Out for Delivery', 'Ready'],
  'Out for Delivery': ['Delivered'],
  Ready: ['Collected'],
  Delivered: [],
  Collected: [],
  Failed: ['Pending'],
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [statusFilter, setStatusFilter] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchOrders = async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page, limit: 10 })
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (startDate) params.set('startDate', startDate)
      if (endDate) params.set('endDate', endDate)
      if (search.trim()) params.set('search', search.trim())

      const res = await fetch(`${API_BASE_URL}/api/admin/orders?${params}`, {
        credentials: 'include',
      })

      if (res.status === 401) {
        window.location.href = '/admin/login'
        return
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.message || 'Failed to fetch orders')
      }

      const data = await res.json()
      setOrders(data.orders || [])
      setTotalPages(data.totalPages || 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchOrders()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, startDate, endDate, page])

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1)
      fetchOrders()
    }, 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const updateStatus = async (orderId, newStatus) => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/admin/orders/${orderId}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ status: newStatus }),
        }
      )

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        alert(data.message || 'Failed to update status')
        return
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.order_id === orderId ? { ...o, status: data.status } : o
        )
      )
    } catch (err) {
      console.error(err)
      alert('Failed to update status')
    }
  }

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE_URL}/api/admin/logout`, {
        method: 'POST',
        credentials: 'include',
      })
    } catch (err) {
      console.error('Logout request failed', err)
    }
    window.location.href = '/admin/login'
  }

  const clearFilters = () => {
    setStatusFilter('all')
    setStartDate('')
    setEndDate('')
    setSearch('')
    setPage(1)
  }

  const hasFilters =
    statusFilter !== 'all' || startDate || endDate || search.trim()

  return (
    <div className="flex min-h-screen bg-[#f9fafb]">
      {/* ===== Sidebar ===== */}
      <aside className="hidden w-64 flex-col border-r border-gray-200 bg-white lg:flex">
        <div className="flex h-20 items-center gap-3 border-b border-gray-100 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
            KZN
          </div>
          <span className="text-lg font-bold text-gray-900">KZN Admin</span>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-6">
          <SidebarLink to="/admin/dashboard" icon={GridIcon} label="Dashboard" />
          <SidebarLink to="/admin/products" icon={BoxIcon} label="Products" />
          <SidebarLink to="/admin/orders" icon={CartIcon} label="Orders" active />
          <SidebarLink to="/admin/quotes" icon={FileIcon} label="Quotes" />
          <SidebarLink to="/admin/inventory" icon={BoxIcon} label="Inventory" />
          <SidebarLink to="/admin/payments" icon={DollarIcon} label="Payments" />
        </nav>
      </aside>

      {/* ===== Main column ===== */}
      <div className="flex flex-1 flex-col">
        {/* Top bar */}
        <header className="flex h-20 items-center justify-end gap-3 border-b border-gray-200 bg-white px-6">
          <Link
            to="/"
            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            View Store
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Logout
          </button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          {/* Header */}
          <div className="mb-6">
            <h1 className="mb-1 text-2xl font-bold text-gray-900">
              Order Management
            </h1>
            <p className="text-sm text-gray-500">View and manage customer orders</p>
          </div>

          {/* Filters */}
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
            >
              {DISPLAY_STATUSES.map((s) => (
                <option key={s} value={s === 'All Orders' ? 'all' : s}>
                  {s}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setPage(1) }}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setPage(1) }}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
            />

            <input
              type="text"
              placeholder="Search customer / email / phone"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-w-[240px] flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
            />

            {hasFilters && (
              <button
                onClick={clearFilters}
                className="rounded-md px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                Clear filters
              </button>
            )}
          </div>

          {loading && <p className="text-sm text-gray-500">Loading orders...</p>}
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {!loading && !error && orders.length === 0 && (
            <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
              <p className="text-sm text-gray-500">No orders match your filters.</p>
            </div>
          )}

          <div className="space-y-6">
            {orders.map((order) => (
              <OrderCard
                key={order.order_id}
                order={order}
                onStatusChange={(newStatus) =>
                  updateStatus(order.order_id, newStatus)
                }
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between rounded-lg border border-gray-200 bg-white px-5 py-3 shadow-sm">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

/* ============== Order Card ============== */

function OrderCard({ order, onStatusChange }) {
  const allowedNext = ALLOWED_TRANSITIONS[order.status] || []
  const canChange = allowedNext.length > 0

  return (
    <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-6 py-4">
        <div>
          <div className="flex items-center gap-3">
            <h3 className="text-base font-bold text-gray-900">
              {order.order_number}
            </h3>
            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
              {order.status}
            </span>
            {order.quote_id && (
              <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-800">
                From quote #{order.quote_id}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-gray-500">
            {new Date(order.created_at).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 px-6 py-4 md:grid-cols-4">
        <div>
          <p className="mb-1 text-xs font-medium text-gray-500">Customer</p>
          <p className="text-sm font-medium text-gray-900">
            {order.customer_name || '—'}
          </p>
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-gray-500">Email</p>
          <p className="text-sm text-gray-900 break-all">
            {order.customer_email || (String(order.customer_contact || '').includes('@') && order.customer_contact) || '—'}
          </p>
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-gray-500">Phone</p>
          <p className="text-sm text-gray-900">
            {order.customer_phone || (!String(order.customer_contact || '').includes('@') && order.customer_contact) || '—'}
          </p>
        </div>
        <div className="text-right md:text-left">
          <p className="mb-1 text-xs font-medium text-gray-500">Total</p>
          <p className="text-base font-bold text-red-600">
            R{order.total_amount.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="px-6 pb-4">
        <p className="mb-1 text-xs font-medium text-gray-500">Payment Status</p>
        <span
          className={[
            'inline-block rounded px-2 py-0.5 text-xs font-medium',
            ['Paid', 'Shipped', 'Out for Delivery', 'Ready', 'Delivered', 'Collected'].includes(order.status)
              ? 'bg-green-100 text-green-800'
              : order.status === 'Failed'
              ? 'bg-red-100 text-red-800'
              : 'bg-gray-100 text-gray-700',
          ].join(' ')}
        >
          {['Paid', 'Shipped', 'Out for Delivery', 'Ready', 'Delivered', 'Collected'].includes(order.status)
            ? 'Paid'
            : order.status === 'Failed'
              ? 'Failed'
              : 'Pending Payment'}
        </span>
      </div>

      <div className="border-t border-gray-100 px-6 py-4">
        <p className="mb-3 text-xs font-medium text-gray-500">
          Items ({order.items.length})
        </p>
        <div className="space-y-3">
          {order.items.map((item) => (
            <div key={item.item_id} className="flex items-center gap-3">
              <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-md bg-gray-100">
                {item.product_image ? (
                  <img
                    src={item.product_image}
                    alt={item.product_name}
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </div>
              <span className="flex-1 text-sm text-gray-900">
                {item.product_name}
              </span>
              <span className="text-xs text-gray-500">
                Qty: {item.quantity}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 bg-gray-50 px-6 py-4">
        <select
          value=""
          onChange={(e) => {
            if (e.target.value) {
              onStatusChange(e.target.value)
              e.target.value = ''
            }
          }}
          disabled={!canChange}
          className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 disabled:opacity-50"
        >
          <option value="">
            {canChange ? 'Change status...' : `${order.status} (final)`}
          </option>
          {allowedNext.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <Link
          to={`/admin/orders/${order.order_id}`}
          className="ml-auto flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <Eye size={14} />
          View Details
        </Link>
      </div>
    </div>
  )
}

/* ============== Sidebar Link ============== */

const SidebarLink = ({ to, icon: Icon, label, active = false }) => (
  <Link
    to={to}
    className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      active
        ? 'bg-red-50 text-red-600'
        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
    }`}
  >
    <Icon className="h-5 w-5" />
    {label}
  </Link>
)

/* ============== Icons ============== */

const GridIcon = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
  </svg>
)

const BoxIcon = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
  </svg>
)

const CartIcon = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
)

const FileIcon = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
)

const DollarIcon = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)
