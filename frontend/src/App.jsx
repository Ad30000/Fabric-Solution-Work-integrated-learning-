import { BrowserRouter, Route, Routes, Outlet } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import Cart from './pages/CartPage'
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard'
import AdminProducts from './pages/AdminProducts'
import Checkout from './pages/Checkout'
import AdminOrders from './pages/AdminOrders'
import OrderConfirmation from './pages/OrderConfirmation'
import QuoteRequest from './pages/QuoteRequest'
import QuoteSuccess from './pages/QuoteSuccess'
import OrderTracking from './pages/OrderTracking'
import AdminQuotes from './pages/AdminQuotes'
import AdminInventory from './pages/AdminInventory'
import AdminPayments from './pages/AdminPayments'
import Terms from './pages/Terms'
import Privacy from './pages/Privacy'
import PrivacyRequest from './pages/PrivacyRequest'
import Sitemap from './pages/Sitemap'
import AdminPrivacy from './pages/AdminPrivacy'
import NotFound from './pages/NotFound'
import AnalyticsTracker from './components/AnalyticsTracker'
import CookieConsent from './components/CookieConsent'
import ScrollToTop from './components/ScrollToTop'
import { CartProvider } from './context/CartContext';
import { AdminAuthProvider } from './context/AdminAuthContext'

function CustomerLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      {/* Sprint 4: target of the "Skip to main content" link */}
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
        <CartProvider> 
          <AdminAuthProvider>
      {/* Analytics only runs after cookie consent (POPIA) */}
      <ScrollToTop />
      <AnalyticsTracker />
      <CookieConsent />

      <Routes>
        <Route element={<CustomerLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/checkout/success" element={<OrderConfirmation />} />
          {/* Sprint 3 */}
          <Route path="/quote" element={<QuoteRequest />} />
          <Route path="/quote/success" element={<QuoteSuccess />} />
          <Route path="/track-order" element={<OrderTracking />} />
          {/* Legal pages */}
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/privacy/request" element={<PrivacyRequest />} />
          <Route path="/sitemap" element={<Sitemap />} />
          {/* Any other URL */}
          <Route path="*" element={<NotFound />} />

        </Route>

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/products" element={<AdminProducts />} />
        <Route path="/admin/orders" element={<AdminOrders />} />
        {/* Sprint 3 */}
        <Route path="/admin/quotes" element={<AdminQuotes />} />
        <Route path="/admin/inventory" element={<AdminInventory />} />
        <Route path="/admin/payments" element={<AdminPayments />} />
        <Route path="/admin/privacy" element={<AdminPrivacy />} />
      </Routes>
      </AdminAuthProvider>
      </CartProvider>


    </BrowserRouter>
  )
}

export default App