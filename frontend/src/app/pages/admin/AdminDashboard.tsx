import React from 'react';
import { Link } from 'react-router';
import { useApp } from '../../contexts/AppContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Package, ShoppingCart, FileText, DollarSign, TrendingUp, Users } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { products, orders, quoteRequests } = useApp();

  const totalRevenue = orders
    .filter(o => o.isPaid)
    .reduce((sum, order) => sum + order.total, 0);

  const pendingOrders = orders.filter(o => !o.isPaid).length;
  const paidOrders = orders.filter(o => o.isPaid).length;
  const pendingQuotes = quoteRequests.filter(q => q.status === 'pending').length;
  const lowStockProducts = products.filter(p => p.stock < 10).length;

  const stats = [
    {
      title: 'Total Products',
      value: products.length,
      icon: Package,
      color: 'bg-blue-500',
      link: '/admin/products'
    },
    {
      title: 'Total Orders',
      value: orders.length,
      icon: ShoppingCart,
      color: 'bg-green-500',
      link: '/admin/orders'
    },
    {
      title: 'Quote Requests',
      value: quoteRequests.length,
      icon: FileText,
      color: 'bg-purple-500',
      link: '/admin/quotes'
    },
    {
      title: 'Total Revenue',
      value: `R${totalRevenue.toFixed(2)}`,
      icon: DollarSign,
      color: 'bg-red-500',
      link: '/admin/orders'
    }
  ];

  const alerts = [];
  if (pendingOrders > 0) alerts.push({ text: `${pendingOrders} pending orders`, link: '/admin/orders' });
  if (pendingQuotes > 0) alerts.push({ text: `${pendingQuotes} pending quotes`, link: '/admin/quotes' });
  if (lowStockProducts > 0) alerts.push({ text: `${lowStockProducts} products low in stock`, link: '/admin/products' });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">Dashboard</h1>
        <p className="text-gray-600">Welcome to your admin dashboard</p>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.title} to={stat.link}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                      <p className="text-2xl">{stat.value}</p>
                    </div>
                    <div className={`w-12 h-12 ${stat.color} rounded-full flex items-center justify-center`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Alerts & Notifications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {alerts.map((alert, index) => (
                <Link key={index} to={alert.link}>
                  <div className="flex items-center gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded hover:bg-yellow-100 transition-colors">
                    <TrendingUp className="h-5 w-5 text-yellow-600" />
                    <span className="text-yellow-800">{alert.text}</span>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {orders.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No orders yet</p>
            ) : (
              <div className="space-y-3">
                {orders.slice(0, 5).map(order => (
                  <Link key={order.id} to={`/admin/orders`}>
                    <div className="flex justify-between items-center p-3 hover:bg-gray-50 rounded transition-colors">
                      <div>
                        <p className="text-sm">{order.id}</p>
                        <p className="text-xs text-gray-600">{order.customerName}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm">R{order.total.toFixed(2)}</p>
                        <p className={`text-xs ${order.isPaid ? 'text-green-600' : 'text-yellow-600'}`}>
                          {order.status}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Quotes</CardTitle>
          </CardHeader>
          <CardContent>
            {quoteRequests.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No quote requests yet</p>
            ) : (
              <div className="space-y-3">
                {quoteRequests.slice(0, 5).map(quote => (
                  <Link key={quote.id} to={`/admin/quotes`}>
                    <div className="flex justify-between items-center p-3 hover:bg-gray-50 rounded transition-colors">
                      <div>
                        <p className="text-sm">{quote.id}</p>
                        <p className="text-xs text-gray-600">{quote.customerName}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs capitalize">{quote.status}</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
