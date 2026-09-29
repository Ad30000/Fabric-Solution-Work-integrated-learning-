import React, { useState, useEffect } from 'react';

const AdminOrderDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Fetch orders whenever filters or page changes
  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        // Build query string
        const params = new URLSearchParams({
          page: currentPage,
          limit: 10, // Assuming 10 per page
          ...(statusFilter && { status: statusFilter }),
          ...(dateRange.start && { startDate: dateRange.start }),
          ...(dateRange.end && { endDate: dateRange.end }),
        });

        const response = await fetch(`/api/admin/orders?${params.toString()}`);
        
        if (response.status === 401) {
          // Token expired or invalid, redirect to login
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
  }, [statusFilter, dateRange, currentPage]); // Re-run when these change

  // Handle Filter Changes (No full reload)
  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1); // Reset to page 1 on new filter
  };

  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setDateRange(prev => ({ ...prev, [name]: value }));
    setCurrentPage(1); // Reset to page 1 on new filter
  };

  return (
    <div className="dashboard-container">
      <h1>Orders Dashboard</h1>

      {/* Filters */}
      <div className="filters-bar">
        <select value={statusFilter} onChange={handleStatusChange}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
        </select>

        <input 
          type="date" 
          name="start" 
          value={dateRange.start} 
          onChange={handleDateChange} 
          placeholder="Start Date"
        />
        <input 
          type="date" 
          name="end" 
          value={dateRange.end} 
          onChange={handleDateChange} 
          placeholder="End Date"
        />
      </div>

      {/* Orders Table */}
      <div className="table-container">
        {loading ? (
          <p>Loading orders...</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.length > 0 ? (
                orders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.id}</td>
                    <td>{order.customerName}</td>
                    <td>{order.itemCount} items</td>
                    <td>R{order.total.toFixed(2)}</td>
                    <td>
                      <span className={`status-badge ${order.paymentStatus}`}>
                        {order.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="no-data">No orders found</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button 
            disabled={currentPage === 1} 
            onClick={() => setCurrentPage(p => p - 1)}
          >
            Previous
          </button>
          <span>Page {currentPage} of {totalPages}</span>
          <button 
            disabled={currentPage === totalPages} 
            onClick={() => setCurrentPage(p => p + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminOrderDashboard;