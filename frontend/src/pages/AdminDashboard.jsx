import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const AdminDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // ✅ ADD: live stats state (replaces the hardcoded values in the cards)
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    quoteRequests: 0,
    totalRevenue: 0,
    pendingOrders: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  // ✅ ADD: fetch stats once on mount
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/admin/stats', {
          credentials: 'include',
        });

        if (res.status === 401) {
          window.location.href = '/admin/login';
          return;
        }

        if (!res.ok) throw new Error('Failed to load stats');

        const data = await res.json();
        setStats({
          totalProducts: data.totalProducts ?? 0,
          totalOrders: data.totalOrders ?? 0,
          quoteRequests: data.quoteRequests ?? 0,
          totalRevenue: Number(data.totalRevenue ?? 0),
          pendingOrders: data.pendingOrders ?? 0,
        });
      } catch (err) {
        console.error('Stats fetch failed:', err);
      } finally {
        setStatsLoading(false);
      }
    };

    fetchStats();
  }, []);

  // Sprint 3: recent quote requests panel
  const [recentQuotes, setRecentQuotes] = useState([]);
  useEffect(() => {
    fetch('/api/admin/quotes', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : { quotes: [] }))
      .then((data) => setRecentQuotes((data.quotes || []).slice(0, 5)))
      .catch(() => setRecentQuotes([]));
  }, []);

  // Existing orders fetch
  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: currentPage,
          limit: 10,
          ...(statusFilter && { status: statusFilter }),
          ...(dateRange.start && { startDate: dateRange.start }),
          ...(dateRange.end && { endDate: dateRange.end }),
        });

        const response = await fetch(`/api/admin/orders?${params.toString()}`, {
          credentials: 'include',
        });

        if (response.status === 401) {
          window.location.href = '/admin/login';
          return;
        }

        const data = await response.json();
        setOrders(data.orders || []);
        setTotalPages(data.totalPages || 1);
      } catch (err) {
        console.error('Failed to fetch orders', err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [statusFilter, dateRange, currentPage]);

  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setDateRange((prev) => ({ ...prev, [name]: value }));
    setCurrentPage(1);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (err) {
      console.error('Logout failed', err);
    }
    window.location.href = '/admin/login';
  };

  return (
    <div className="flex min-h-screen bg-[#f9fafb]">
      {/* ===== Sidebar ===== */}
      <aside className="hidden w-64 flex-col bg-white border-r border-gray-200 lg:flex">
        <div className="flex h-20 items-center gap-3 border-b border-gray-100 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
            KZN
          </div>
          <span className="text-lg font-bold text-gray-900">KZN Admin</span>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-6">
          <SidebarLink to="/admin/dashboard" icon={GridIcon} label="Dashboard" active />
          <SidebarLink to="/admin/products" icon={BoxIcon} label="Products" />
          <SidebarLink to="/admin/orders" icon={CartIcon} label="Orders" />
          <SidebarLink to="/admin/quotes" icon={FileIcon} label="Quotes" />
          <SidebarLink to="/admin/inventory" icon={BoxIcon} label="Inventory" />
          <SidebarLink to="/admin/payments" icon={DollarIcon} label="Payments" />
        </nav>
      </aside>

      {/* ===== Main ===== */}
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

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <h1 className="mb-1 text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="mb-6 text-sm text-gray-500">Welcome to your admin dashboard</p>

          {/* ===== Stat Cards — now live ===== */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Products"
              value={statsLoading ? '—' : stats.totalProducts}
              color="bg-blue-500"
              icon={BoxIcon}
            />
            <StatCard
              label="Total Orders"
              value={statsLoading ? '—' : stats.totalOrders}
              color="bg-green-500"
              icon={CartIcon}
            />
            <StatCard
              label="Quote Requests"
              value={statsLoading ? '—' : stats.quoteRequests}
              color="bg-purple-500"
              icon={FileIcon}
            />
            <StatCard
              label="Total Revenue"
              value={statsLoading ? '—' : `R${stats.totalRevenue.toFixed(2)}`}
              color="bg-red-500"
              icon={DollarIcon}
            />
          </div>

          {/* ===== Alerts — pending orders count is now live ===== */}
          <div className="mb-6 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-base font-semibold text-gray-900">Alerts &amp; Notifications</h3>
            <div className="flex items-center gap-3 rounded-md border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
              <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
              {statsLoading
                ? 'Loading alerts...'
                : `${stats.pendingOrders} pending ${
                    stats.pendingOrders === 1 ? 'order' : 'orders'
                  }`}
            </div>
          </div>

          {/* ===== Filters ===== */}
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <select
              value={statusFilter}
              onChange={handleStatusChange}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Paid">Paid</option>
              <option value="Shipped">Shipped</option>
              <option value="Out for Delivery">Out for Delivery</option>
              <option value="Ready">Ready</option>
              <option value="Delivered">Delivered</option>
              <option value="Collected">Collected</option>
              <option value="Failed">Failed</option>
            </select>

            <input
              type="date"
              name="start"
              value={dateRange.start}
              onChange={handleDateChange}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
            />
            <input
              type="date"
              name="end"
              value={dateRange.end}
              onChange={handleDateChange}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
            />
          </div>

          {/* ===== Bottom Panels ===== */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent Orders */}
            <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-base font-semibold text-gray-900">Recent Orders</h3>
              {loading ? (
                <p className="text-sm text-gray-500">Loading orders...</p>
              ) : orders.length > 0 ? (
                <div className="space-y-4">
                  {orders.slice(0, 5).map((order) => (
                    <div
                      key={order.order_id}
                      className="flex items-start justify-between border-b border-gray-100 pb-3 last:border-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {order.order_number || `ORD-${order.order_id}`}
                        </p>
                        <p className="text-xs text-gray-500">
                          {order.customer_name || '—'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-gray-900">
                          R{Number(order.total_amount).toFixed(2)}
                        </p>
                        <span
                          className={`text-xs font-medium capitalize ${
                            order.status === 'Shipped' || order.status === 'Pending'
                              ? 'text-yellow-600'
                              : order.status === 'Paid' ||
                                order.status === 'Delivered' ||
                                order.status === 'Collected'
                              ? 'text-green-600'
                              : 'text-gray-500'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No recent orders</p>
              )}
            </div>

            {/* Recent Quotes */}
            <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-base font-semibold text-gray-900">Recent Quotes</h3>
              {recentQuotes.length === 0 ? (
                <div className="flex h-32 items-center justify-center">
                  <p className="text-sm text-gray-500">No quote requests yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentQuotes.map((quote) => (
                    <Link
                      key={quote.quote_id}
                      to="/admin/quotes"
                      className="flex items-start justify-between border-b border-gray-100 pb-3 last:border-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-semibold text-gray-900">Quote #{quote.quote_id}</p>
                        <p className="text-xs text-gray-500">{quote.name}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-gray-900">
                          {quote.admin_price ? `R${Number(quote.admin_price).toFixed(2)}` : '—'}
                        </p>
                        <span className="text-xs font-medium text-purple-600">{quote.status}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ===== Pagination ===== */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between rounded-lg border border-gray-200 bg-white px-5 py-3 shadow-sm">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;

/* ============================================================
   Helper components
   ============================================================ */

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
);

const StatCard = ({ label, value, color, icon: Icon }) => (
  <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
    <div>
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
    </div>
    <div className={`flex h-10 w-10 items-center justify-center rounded-full text-white ${color}`}>
      <Icon className="h-5 w-5" />
    </div>
  </div>
);

/* ===== Inline SVG icons ===== */
const GridIcon = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
  </svg>
);

const BoxIcon = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
  </svg>
);

const CartIcon = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);

const FileIcon = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

const DollarIcon = (props) => (
  <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);