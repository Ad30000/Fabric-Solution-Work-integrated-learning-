import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useApp } from '../contexts/AppContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { ShoppingCart, Search, Heart, PackageX, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { Product } from '../types';

const PLACEHOLDER_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect width='400' height='300' fill='%23f3f4f6'/%3E%3Ctext x='50%25' y='50%25' font-family='sans-serif' font-size='14' fill='%239ca3af' text-anchor='middle' dominant-baseline='middle'%3ENo Image%3C/text%3E%3C/svg%3E";

function ProductCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <Skeleton className="w-full h-48" />
      <CardContent className="p-4 space-y-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-7 w-24" />
        <div className="flex gap-2 pt-1">
          <Skeleton className="h-9 flex-1" />
          <Skeleton className="h-9 w-12" />
        </div>
      </CardContent>
    </Card>
  );
}

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
}

function ProductCard({ product, onAddToCart, isFavorite, onToggleFavorite }: ProductCardProps) {
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const inStock = product.stock > 0;
  const displayPrice = product.onSale && product.salePrice ? product.salePrice : product.price;

  const handleCardClick = () => {
    navigate(`/products/${product.id}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      navigate(`/products/${product.id}`);
    }
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!inStock) return;
    setAddingToCart(true);
    onAddToCart(product);
    setTimeout(() => setAddingToCart(false), 1200);
  };

  const handleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleFavorite(product.id);
  };

  const handleFavoriteKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      onToggleFavorite(product.id);
    }
  };

  const handleCartKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.stopPropagation();
    }
  };

  return (
    <div
      role="article"
      aria-label={`View details for ${product.name}`}
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={handleKeyDown}
      className={[
        "group relative rounded-lg border bg-white cursor-pointer",
        "transition-all duration-300",
        "hover:shadow-2xl hover:border-red-300 hover:-translate-y-2",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2",
        !inStock ? "opacity-75" : "",
      ].join(" ")}
    >
      {/* Image area */}
      <div className="relative w-full aspect-[4/3] overflow-hidden rounded-t-lg bg-gray-100">
        <img
          src={imgError || !product.image ? PLACEHOLDER_IMAGE : product.image}
          alt={product.name}
          onError={() => setImgError(true)}
          className={[
            "w-full h-full object-cover transition-transform duration-300 group-hover:scale-105",
            !inStock ? "grayscale" : "",
          ].join(" ")}
        />

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {product.onSale && <Badge className="bg-red-600 text-white text-xs">SALE</Badge>}
        </div>
        <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
          {!inStock && <Badge className="bg-gray-700 text-white text-xs">Out of Stock</Badge>}
          {inStock && product.stock < 10 && (
            <Badge className="bg-orange-500 text-white text-xs">Only {product.stock} left</Badge>
          )}
        </div>

        {/* Favorite button */}
        <button
          type="button"
          aria-label={isFavorite ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={isFavorite}
          tabIndex={0}
          onClick={handleFavorite}
          onKeyDown={handleFavoriteKeyDown}
          className={[
            "absolute bottom-2 right-2 p-1.5 rounded-full bg-white/90 shadow",
            "transition-all duration-150 hover:scale-110",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600",
            isFavorite ? "text-red-600" : "text-gray-400 hover:text-red-500",
          ].join(" ")}
        >
          <Heart className="h-4 w-4" fill={isFavorite ? "currentColor" : "none"} />
        </button>
      </div>

      {/* Card content */}
      <div className="p-4">
        <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{product.category}</p>
        <h3 className="text-base font-semibold leading-snug mb-1 line-clamp-2">{product.name}</h3>
        <p className="text-sm text-gray-500 mb-3 line-clamp-2">{product.description}</p>

        {/* Price */}
        <div className="mb-2">
          {product.onSale && product.salePrice ? (
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-red-600">R{product.salePrice.toFixed(2)}</span>
              <span className="text-sm text-gray-400 line-through">R{product.price.toFixed(2)}</span>
              <span className="text-xs text-green-600 font-medium">
                {Math.round((1 - product.salePrice / product.price) * 100)}% off
              </span>
            </div>
          ) : (
            <span className="text-xl font-bold text-red-600">R{product.price.toFixed(2)}</span>
          )}
        </div>

        {/* Stock status */}
        <div className="text-xs mb-3">
          {inStock ? (
            <span className="text-green-600">In Stock ({product.stock} available)</span>
          ) : (
            <span className="text-red-600 font-medium">Out of Stock</span>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => { e.stopPropagation(); navigate(`/products/${product.id}`); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/products/${product.id}`); } }}
            className="flex-1 inline-flex items-center justify-center rounded-md border border-gray-300 text-sm font-medium px-3 py-2 cursor-pointer hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-1"
            aria-label={`View details for ${product.name}`}
          >
            View Details
          </span>
          <button
            type="button"
            aria-label={inStock ? `Add ${product.name} to cart` : `${product.name} is out of stock`}
            tabIndex={0}
            disabled={!inStock}
            onClick={handleAddToCart}
            onKeyDown={handleCartKeyDown}
            className={[
              "flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-1",
              addingToCart
                ? "bg-green-600 text-white scale-95"
                : inStock
                  ? "bg-black text-white hover:bg-gray-800"
                  : "bg-gray-200 text-gray-400 cursor-not-allowed",
            ].join(" ")}
          >
            <ShoppingCart className="h-4 w-4" />
            {addingToCart && <span className="text-xs">Added!</span>}
          </button>
        </div>
      </div>
    </div>
  );
}

const SORT_OPTIONS = [
  { value: 'default', label: 'Default' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name-asc', label: 'Name: A–Z' },
  { value: 'name-desc', label: 'Name: Z–A' },
  { value: 'stock-desc', label: 'In Stock First' },
];

export const ProductsPage: React.FC = () => {
  const { products, addToCart } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('kzn_favorites');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });

  // Persist filters/sort in URL search params for back-button restoration
  const searchQuery = searchParams.get('q') || '';
  const categoryFilter = searchParams.get('category') || 'all';
  const priceRange = searchParams.get('price') || 'all';
  const sortOrder = searchParams.get('sort') || 'default';

  const updateParam = useCallback((key: string, value: string) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (!value || value === 'all' || value === 'default') {
        next.delete(key);
      } else {
        next.set(key, value);
      }
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const setSearchQuery = (v: string) => updateParam('q', v);
  const setCategoryFilter = (v: string) => updateParam('category', v);
  const setPriceRange = (v: string) => updateParam('price', v);
  const setSortOrder = (v: string) => updateParam('sort', v);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    localStorage.setItem('kzn_favorites', JSON.stringify([...favorites]));
  }, [favorites]);

  const toggleFavorite = (id: string) => {
    setFavorites(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        toast('Removed from wishlist');
      } else {
        next.add(id);
        toast.success('Added to wishlist', { icon: '♥' });
      }
      return next;
    });
  };

  const handleAddToCart = (product: Product) => {
    addToCart(product, 1);
    toast.success(`${product.name} added to cart`, {
      description: 'Check your cart when ready to checkout.',
      action: { label: 'View Cart', onClick: () => window.location.assign('/cart') },
    });
  };

  const filteredProducts = useMemo(() => {
    let result = products.filter(product => {
      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
      const price = product.onSale && product.salePrice ? product.salePrice : product.price;
      let matchesPrice = true;
      if (priceRange === '0-200') matchesPrice = price <= 200;
      else if (priceRange === '200-500') matchesPrice = price > 200 && price <= 500;
      else if (priceRange === '500+') matchesPrice = price > 500;
      return matchesSearch && matchesCategory && matchesPrice;
    });

    switch (sortOrder) {
      case 'price-asc':
        result = [...result].sort((a, b) => {
          const pa = a.onSale && a.salePrice ? a.salePrice : a.price;
          const pb = b.onSale && b.salePrice ? b.salePrice : b.price;
          return pa - pb;
        });
        break;
      case 'price-desc':
        result = [...result].sort((a, b) => {
          const pa = a.onSale && a.salePrice ? a.salePrice : a.price;
          const pb = b.onSale && b.salePrice ? b.salePrice : b.price;
          return pb - pa;
        });
        break;
      case 'name-asc':
        result = [...result].sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'name-desc':
        result = [...result].sort((a, b) => b.name.localeCompare(a.name));
        break;
      case 'stock-desc':
        result = [...result].sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
        break;
    }

    return result;
  }, [products, searchQuery, categoryFilter, priceRange, sortOrder]);

  const hasActiveFilters = searchQuery || categoryFilter !== 'all' || priceRange !== 'all' || sortOrder !== 'default';

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold mb-2">Product Catalogue</h1>
        <p className="text-gray-500 mb-8">Browse our full range of fabrics, leather, fasteners and upholstery tools.</p>

        {/* Filters */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="grid md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="search">Search Products</Label>
                <div className="relative mt-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                  <Input
                    id="search"
                    placeholder="Search by name or description..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="category">Category</Label>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger id="category" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="fabrics">Fabrics</SelectItem>
                    <SelectItem value="leather">Genuine Leather</SelectItem>
                    <SelectItem value="staples">Staples &amp; Fasteners</SelectItem>
                    <SelectItem value="tools">Upholstery Tools</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="price">Price Range</Label>
                <Select value={priceRange} onValueChange={setPriceRange}>
                  <SelectTrigger id="price" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Prices</SelectItem>
                    <SelectItem value="0-200">R0 – R200</SelectItem>
                    <SelectItem value="200-500">R200 – R500</SelectItem>
                    <SelectItem value="500+">R500+</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Sort + active filter count */}
            <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-gray-500" />
                <Label htmlFor="sort" className="text-sm">Sort by</Label>
                <Select value={sortOrder} onValueChange={setSortOrder}>
                  <SelectTrigger id="sort" className="w-48 h-8 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map(o => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  Clear all filters
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Results count */}
        {!loading && (
          <div className="mb-4">
            <p className="text-gray-500 text-sm">
              Showing <span className="font-semibold text-gray-800">{filteredProducts.length}</span>{' '}
              {filteredProducts.length === 1 ? 'product' : 'products'}
              {hasActiveFilters && ' matching your filters'}
            </p>
          </div>
        )}

        {/* Skeleton loader */}
        {loading && (
          <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && filteredProducts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <PackageX className="h-16 w-16 text-gray-300 mb-4" />
            <h2 className="text-xl font-semibold text-gray-700 mb-2">No products found</h2>
            <p className="text-gray-500 mb-6 max-w-xs">
              We couldn&apos;t find anything matching your current filters. Try adjusting your search or clear all filters.
            </p>
            <Button
              onClick={clearFilters}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Clear Filters
            </Button>
          </div>
        )}

        {/* Product grid */}
        {!loading && filteredProducts.length > 0 && (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredProducts.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={handleAddToCart}
                isFavorite={favorites.has(product.id)}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
