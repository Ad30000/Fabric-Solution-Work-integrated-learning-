import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import { useApp } from '../contexts/AppContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { ArrowLeft, ShoppingCart, Package, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, addToCart } = useApp();
  const [quantity, setQuantity] = useState(1);

  const product = products.find(p => p.id === id);

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8 text-center">
          <h2 className="text-2xl mb-4">Product not found</h2>
          <Link to="/products">
            <Button>Back to Products</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const displayPrice = product.onSale && product.salePrice ? product.salePrice : product.price;
  const inStock = product.stock > 0;

  const handleAddToCart = () => {
    if (quantity > product.stock) {
      toast.error('Not enough stock available');
      return;
    }
    addToCart(product, quantity);
    toast.success(`${quantity} x ${product.name} added to cart`);
  };


  const handleRequestQuote = () => {
    if (quantity > product.stock) {
      toast.error('Not enough stock available');
      return;
    }
    addToCart(product, quantity);
    navigate('/quote');
  };

  const handleBuyNow = () => {
    if (quantity > product.stock) {
      toast.error('Not enough stock available');
      return;
    }
    addToCart(product, quantity);
    navigate('/cart');
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <Button 
          variant="ghost" 
          className="mb-6"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Image */}
          <div className="relative">
            <img 
              src={product.image} 
              alt={product.name}
              className="w-full h-96 object-cover rounded-lg"
            />
            {product.onSale && (
              <Badge className="absolute top-4 left-4 bg-red-600 text-lg px-4 py-2">
                SALE
              </Badge>
            )}
          </div>

          {/* Details */}
          <div>
            <p className="text-sm text-gray-500 uppercase mb-2">
              {product.category}
            </p>
            <h1 className="text-4xl mb-4">{product.name}</h1>
            
            <div className="mb-6">
              {product.onSale && product.salePrice ? (
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl text-red-600">
                    R{product.salePrice.toFixed(2)}
                  </span>
                  <span className="text-2xl text-gray-500 line-through">
                    R{product.price.toFixed(2)}
                  </span>
                  <Badge className="bg-red-100 text-red-700">
                    Save R{(product.price - product.salePrice).toFixed(2)}
                  </Badge>
                </div>
              ) : (
                <span className="text-4xl text-red-600">
                  R{product.price.toFixed(2)}
                </span>
              )}
            </div>

            <Card className="mb-6">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Package className="h-5 w-5 text-gray-600" />
                  <span className="text-lg">Stock Availability</span>
                </div>
                {inStock ? (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-5 w-5" />
                    <span>{product.stock} units available</span>
                  </div>
                ) : (
                  <div className="text-red-600">
                    Out of Stock
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="mb-6">
              <h3 className="text-xl mb-2">Description</h3>
              <p className="text-gray-700 leading-relaxed">{product.description}</p>
            </div>

            {inStock && (
              <div className="mb-6">
                <Label htmlFor="quantity">Quantity</Label>
                <div className="flex gap-2 mt-2">
                  <Button
                    variant="outline"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  >
                    -
                  </Button>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    max={product.stock}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Math.min(product.stock, parseInt(e.target.value) || 1)))}
                    className="w-24 text-center"
                  />
                  <Button
                    variant="outline"
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  >
                    +
                  </Button>
                </div>
              </div>
            )}

            <div className="flex gap-4">
              <Button
                size="lg"
                className="flex-1 bg-black hover:bg-gray-800"
                onClick={handleAddToCart}
                disabled={!inStock}
              >
                <ShoppingCart className="mr-2 h-5 w-5" />
                Add to Cart
              </Button>
              <Button
                size="lg"
                className="flex-1 bg-red-600 hover:bg-red-700"
                onClick={handleBuyNow}
                disabled={!inStock}
              >
                Buy Now
              </Button>
            </div>

            <div className="mt-4">
              <Button variant="outline" size="lg" className="w-full" onClick={handleRequestQuote}>
                Request a Quote
              </Button>
            </div>
          </div>
        </div>

        {/* Related Products */}
        <div className="mt-16">
          <h2 className="text-3xl mb-6">Related Products</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {products
              .filter(p => p.category === product.category && p.id !== product.id)
              .slice(0, 4)
              .map(relatedProduct => (
                <Link key={relatedProduct.id} to={`/products/${relatedProduct.id}`}>
                  <Card className="overflow-hidden hover:shadow-lg transition-shadow">
                    <img 
                      src={relatedProduct.image} 
                      alt={relatedProduct.name}
                      className="w-full h-40 object-cover"
                    />
                    <CardContent className="p-4">
                      <h3 className="text-lg mb-2 line-clamp-1">{relatedProduct.name}</h3>
                      <p className="text-xl text-red-600">
                        R{(relatedProduct.onSale && relatedProduct.salePrice ? relatedProduct.salePrice : relatedProduct.price).toFixed(2)}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
