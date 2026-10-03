import React from 'react';
import { Link, useNavigate } from 'react-router';
import { useApp } from '../contexts/AppContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { ShoppingCart, Sparkles, Package, Award } from 'lucide-react';
import { toast } from 'sonner';

export const HomePage: React.FC = () => {
  const { products, addToCart } = useApp();
  const navigate = useNavigate();
  const featuredProducts = products.filter(p => p.featured);
  const saleProducts = products.filter(p => p.onSale);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-red-600 to-black text-white py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-5xl md:text-6xl mb-6">KZN Fasteners & Fabrics</h1>
          <p className="text-xl md:text-2xl mb-8 max-w-2xl">
            Your premier destination for quality fabrics, genuine leather, staples, and upholstery tools in KwaZulu-Natal.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link to="/products">
              <Button size="lg" className="bg-white text-black hover:bg-gray-100">
                <ShoppingCart className="mr-2 h-5 w-5" />
                Shop Now
              </Button>
            </Link>
            <Link to="/quote">
              <Button size="lg" variant="outline" className="bg-transparent border-white text-white hover:bg-white hover:text-black">
                Request a Quote
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-red-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Package className="h-8 w-8 text-red-600" />
              </div>
              <h3 className="text-xl mb-2">Wide Selection</h3>
              <p className="text-gray-600">Premium fabrics, leather, and upholstery supplies</p>
            </div>
            <div className="text-center">
              <div className="bg-red-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Award className="h-8 w-8 text-red-600" />
              </div>
              <h3 className="text-xl mb-2">Quality Guaranteed</h3>
              <p className="text-gray-600">Only the finest materials for your projects</p>
            </div>
            <div className="text-center">
              <div className="bg-red-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Sparkles className="h-8 w-8 text-red-600" />
              </div>
              <h3 className="text-xl mb-2">Expert Support</h3>
              <p className="text-gray-600">Professional advice for all your upholstery needs</p>
            </div>
          </div>
        </div>
      </section>

      {/* Sale Products */}
      {saleProducts.length > 0 && (
        <section className="py-16 px-4 bg-red-50">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-3 mb-8">
              <Sparkles className="h-8 w-8 text-red-600" />
              <h2 className="text-3xl">Special Offers</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {saleProducts.map(product => (
                <div
                  key={product.id}
                  role="article"
                  aria-label={`View details for ${product.name}`}
                  tabIndex={0}
                  onClick={() => navigate(`/products/${product.id}`)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/products/${product.id}`); } }}
                  className="group rounded-lg border bg-white cursor-pointer transition-all duration-300 hover:shadow-2xl hover:border-red-300 hover:-translate-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
                >
                  <div className="relative w-full aspect-[4/3] overflow-hidden rounded-t-lg bg-gray-100">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <Badge className="absolute top-2 right-2 bg-red-600">SALE</Badge>
                  </div>
                  <div className="p-4">
                    <h3 className="text-lg font-semibold mb-2">{product.name}</h3>
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-2xl font-bold text-red-600">
                        R{product.salePrice?.toFixed(2)}
                      </span>
                      <span className="text-sm text-gray-400 line-through">
                        R{product.price.toFixed(2)}
                      </span>
                      {product.salePrice && (
                        <span className="text-xs text-green-600 font-medium">
                          {Math.round((1 - product.salePrice / product.price) * 100)}% off
                        </span>
                      )}
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <Button
                        className="w-full bg-red-600 hover:bg-red-700"
                        onClick={(e) => { e.stopPropagation(); navigate(`/products/${product.id}`); }}
                      >
                        View Details
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl mb-8">Featured Products</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {featuredProducts.map(product => {
              const inStock = product.stock > 0;
              const displayPrice = product.onSale && product.salePrice ? product.salePrice : product.price;
              return (
                <div
                  key={product.id}
                  role="article"
                  aria-label={`View details for ${product.name}`}
                  tabIndex={0}
                  onClick={() => navigate(`/products/${product.id}`)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/products/${product.id}`); } }}
                  className="group rounded-lg border bg-white cursor-pointer transition-all duration-300 hover:shadow-2xl hover:border-red-300 hover:-translate-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
                >
                  <div className="relative w-full aspect-[4/3] overflow-hidden rounded-t-lg bg-gray-100">
                    <img
                      src={product.image}
                      alt={product.name}
                      className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${!inStock ? 'grayscale' : ''}`}
                    />
                    {!inStock && <Badge className="absolute top-2 right-2 bg-gray-700">Out of Stock</Badge>}
                    {inStock && product.stock < 10 && <Badge className="absolute top-2 right-2 bg-orange-500">Low Stock</Badge>}
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-gray-500 uppercase mb-1">{product.category}</p>
                    <h3 className="text-base font-semibold mb-2 line-clamp-1">{product.name}</h3>
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-xl font-bold text-red-600">R{displayPrice.toFixed(2)}</span>
                      {product.onSale && product.salePrice && (
                        <span className="text-sm text-gray-400 line-through">R{product.price.toFixed(2)}</span>
                      )}
                    </div>
                    <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => { e.stopPropagation(); navigate(`/products/${product.id}`); }}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/products/${product.id}`); } }}
                        className="flex-1 inline-flex items-center justify-center rounded-md border border-gray-300 text-sm font-medium px-3 py-2 cursor-pointer hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-1"
                      >
                        View
                      </span>
                      <button
                        type="button"
                        aria-label={inStock ? `Add ${product.name} to cart` : 'Out of stock'}
                        disabled={!inStock}
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(product, 1);
                          toast.success(`${product.name} added to cart`);
                        }}
                        className={`flex items-center justify-center px-3 py-2 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-1 ${inStock ? 'bg-black text-white hover:bg-gray-800' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                      >
                        <ShoppingCart className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="text-center mt-8">
            <Link to="/products">
              <Button size="lg" className="bg-black hover:bg-gray-800">
                View All Products
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl mb-8">Shop by Category</h2>
          <div className="grid md:grid-cols-4 gap-6">
            <Link to="/products?category=fabrics">
              <Card className="overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 hover:scale-[1.02] cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1731275539163-09b8e4f7cac2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmYWJyaWMlMjB0ZXh0aWxlJTIwcmVkJTIwcGF0dGVybnN8ZW58MXx8fHwxNzc2MzUwMzg0fDA&ixlib=rb-4.1.0&q=80&w=1080"
                  alt="Fabrics"
                  className="w-full h-32 object-cover"
                />
                <CardContent className="p-4">
                  <h3 className="text-xl text-center">Fabrics</h3>
                </CardContent>
              </Card>
            </Link>
            <Link to="/products?category=leather">
              <Card className="overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 hover:scale-[1.02] cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1741086154510-522e68f76933?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnZW51aW5lJTIwbGVhdGhlciUyMGJyb3duJTIwdGV4dHVyZXxlbnwxfHx8fDE3NzYzNTAzODR8MA&ixlib=rb-4.1.0&q=80&w=1080"
                  alt="Leather"
                  className="w-full h-32 object-cover"
                />
                <CardContent className="p-4">
                  <h3 className="text-xl text-center">Genuine Leather</h3>
                </CardContent>
              </Card>
            </Link>
            <Link to="/products?category=staples">
              <Card className="overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 hover:scale-[1.02] cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1596213812335-ac67c2d653d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx1cGhvbHN0ZXJ5JTIwdG9vbHMlMjBzdGFwbGVzfGVufDF8fHx8MTc3NjM1MDM4NHww&ixlib=rb-4.1.0&q=80&w=1080"
                  alt="Staples"
                  className="w-full h-32 object-cover"
                />
                <CardContent className="p-4">
                  <h3 className="text-xl text-center">Staples & Fasteners</h3>
                </CardContent>
              </Card>
            </Link>
            <Link to="/products?category=tools">
              <Card className="overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 hover:scale-[1.02] cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1596213812335-ac67c2d653d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx1cGhvbHN0ZXJ5JTIwdG9vbHMlMjBzdGFwbGVzfGVufDF8fHx8MTc3NjM1MDM4NHww&ixlib=rb-4.1.0&q=80&w=1080"
                  alt="Tools"
                  className="w-full h-32 object-cover"
                />
                <CardContent className="p-4">
                  <h3 className="text-xl text-center">Upholstery Tools</h3>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 bg-black text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl mb-4">Need Expert Advice?</h2>
          <p className="text-xl mb-8">
            Contact us for personalized recommendations and bulk order quotes
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link to="/quote">
              <Button size="lg" className="bg-red-600 hover:bg-red-700">
                Request a Quote
              </Button>
            </Link>
            <Button 
              size="lg" 
              variant="outline"
              className="border-white text-white hover:bg-white hover:text-black"
              onClick={() => {
                window.open('https://wa.me/27123456789?text=Hello, I need assistance with upholstery supplies', '_blank');
              }}
            >
              WhatsApp Us
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};
