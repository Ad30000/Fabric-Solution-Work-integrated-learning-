import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { AdminLayout } from './components/AdminLayout';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { QuoteRequestPage } from './pages/QuoteRequestPage';
import { QuoteSuccessPage } from './pages/QuoteSuccessPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { AdminLogin } from './pages/admin/AdminLogin';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminProducts } from './pages/admin/AdminProducts';
import { AdminOrders } from './pages/admin/AdminOrders';
import { AdminQuotes } from './pages/admin/AdminQuotes';
import { AdminInventory } from './pages/admin/AdminInventory';
import { AdminPayments } from './pages/admin/AdminPayments';
import { NotFound } from './pages/NotFound';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout><HomePage /></Layout>
  },
  {
    path: '/products',
    element: <Layout><ProductsPage /></Layout>
  },
  {
    path: '/products/:id',
    element: <Layout><ProductDetailPage /></Layout>
  },
  {
    path: '/cart',
    element: <Layout><CartPage /></Layout>
  },
  {
    path: '/checkout',
    element: <Layout><CheckoutPage /></Layout>
  },
  {
    path: '/quote',
    element: <Layout><QuoteRequestPage /></Layout>
  },
  {
    path: '/quote-success',
    element: <Layout><QuoteSuccessPage /></Layout>
  },
  {
    path: '/order-tracking',
    element: <Layout><OrderTrackingPage /></Layout>
  },
  {
    path: '/admin/login',
    element: <AdminLogin />
  },
  {
    path: '/admin',
    element: <AdminLayout><AdminDashboard /></AdminLayout>
  },
  {
    path: '/admin/products',
    element: <AdminLayout><AdminProducts /></AdminLayout>
  },
  {
    path: '/admin/orders',
    element: <AdminLayout><AdminOrders /></AdminLayout>
  },
  {
    path: '/admin/quotes',
    element: <AdminLayout><AdminQuotes /></AdminLayout>
  },
  {
    path: '/admin/inventory',
    element: <AdminLayout><AdminInventory /></AdminLayout>
  },
  {
    path: '/admin/payments',
    element: <AdminLayout><AdminPayments /></AdminLayout>
  },
  {
    path: '*',
    element: <Layout><NotFound /></Layout>
  }
]);
