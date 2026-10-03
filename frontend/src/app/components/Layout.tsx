import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router';
import { useApp } from '../contexts/AppContext';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ShoppingCart, User, Search, Menu, X } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from './ui/sheet';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { cart, isAdmin, logout } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const cartItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/products', label: 'Products' },
    { to: '/quote', label: 'Request Quote' },
    { to: '/order-tracking', label: 'Track Order' }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-black text-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center">
                <span className="text-white text-xl">KZN</span>
              </div>
              <div>
                <h1 className="text-xl">KZN Fasteners & Fabrics</h1>
                <p className="text-xs text-gray-400">Quality Upholstery Supplies</p>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-6">
              {navLinks.map(link => (
                <Link 
                  key={link.to}
                  to={link.to}
                  className={`hover:text-red-500 transition-colors ${
                    location.pathname === link.to ? 'text-red-500' : ''
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                className="relative text-white hover:text-red-500"
                onClick={() => navigate('/cart')}
              >
                <ShoppingCart className="h-5 w-5" />
                {cartItemsCount > 0 && (
                  <Badge className="absolute -top-1 -right-1 bg-red-600 text-white min-w-5 h-5 flex items-center justify-center p-0 text-xs">
                    {cartItemsCount}
                  </Badge>
                )}
              </Button>

              {isAdmin ? (
                <div className="hidden md:flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-white hover:text-red-500"
                    onClick={() => navigate('/admin')}
                  >
                    <User className="h-4 w-4 mr-2" />
                    Admin
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-white hover:text-red-500"
                    onClick={logout}
                  >
                    Logout
                  </Button>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  className="hidden md:flex text-white hover:text-red-500"
                  onClick={() => navigate('/admin/login')}
                >
                  <User className="h-5 w-5" />
                </Button>
              )}

              {/* Mobile Menu */}
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="md:hidden text-white">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-64">
                  <nav className="flex flex-col gap-4 mt-8">
                    {navLinks.map(link => (
                      <Link 
                        key={link.to}
                        to={link.to}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`text-lg hover:text-red-600 transition-colors ${
                          location.pathname === link.to ? 'text-red-600' : ''
                        }`}
                      >
                        {link.label}
                      </Link>
                    ))}
                    {isAdmin ? (
                      <>
                        <Link 
                          to="/admin"
                          onClick={() => setMobileMenuOpen(false)}
                          className="text-lg hover:text-red-600 transition-colors"
                        >
                          Admin Dashboard
                        </Link>
                        <button 
                          onClick={() => {
                            logout();
                            setMobileMenuOpen(false);
                          }}
                          className="text-lg hover:text-red-600 transition-colors text-left"
                        >
                          Logout
                        </button>
                      </>
                    ) : (
                      <Link 
                        to="/admin/login"
                        onClick={() => setMobileMenuOpen(false)}
                        className="text-lg hover:text-red-600 transition-colors"
                      >
                        Admin Login
                      </Link>
                    )}
                  </nav>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-lg mb-4">KZN Fasteners & Fabrics</h3>
              <p className="text-sm text-gray-400">
                Your trusted supplier of quality upholstery materials, fabrics, and tools.
              </p>
            </div>
            <div>
              <h4 className="mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><Link to="/products" className="hover:text-white">Products</Link></li>
                <li><Link to="/quote" className="hover:text-white">Request Quote</Link></li>
                <li><Link to="/order-tracking" className="hover:text-white">Track Order</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4">Categories</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><Link to="/products?category=fabrics" className="hover:text-white">Fabrics</Link></li>
                <li><Link to="/products?category=leather" className="hover:text-white">Leather</Link></li>
                <li><Link to="/products?category=staples" className="hover:text-white">Staples</Link></li>
                <li><Link to="/products?category=tools" className="hover:text-white">Tools</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4">Contact Us</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>Phone: +27 12 345 6789</li>
                <li>Email: info@kznfasteners.co.za</li>
                <li>
                  <Button 
                    variant="link" 
                    className="text-green-400 hover:text-green-300 p-0 h-auto"
                    onClick={() => window.open('https://wa.me/27123456789', '_blank')}
                  >
                    WhatsApp Us
                  </Button>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm text-gray-400">
            <p>&copy; 2026 KZN Fasteners & Fabrics. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
