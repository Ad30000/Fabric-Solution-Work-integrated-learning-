import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, CartItem, Order, QuoteRequest } from '../types';
import { mockProducts } from '../data/mockProducts';
import { api, clearAdminApiToken } from '../api/client';

interface AppContextType {
  // Products
  products: Product[];
  updateProduct: (product: Product) => void;
  addProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  refreshProducts: () => Promise<void>;
  
  // Cart
  cart: CartItem[];
  addToCart: (product: Product, quantity: number) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  cartTotal: number;
  
  // Orders
  orders: Order[];
  createOrder: (order: Omit<Order, 'id' | 'createdAt'>) => Order;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  markOrderPaid: (orderId: string) => void;
  
  // Quote Requests
  quoteRequests: QuoteRequest[];
  createQuoteRequest: (quote: Omit<QuoteRequest, 'id' | 'createdAt' | 'status'>) => QuoteRequest;
  updateQuotePrice: (quoteId: string, price: number) => void;
  convertQuoteToOrder: (quoteId: string) => void;
  
  // Auth
  isAdmin: boolean;
  login: (password: string) => boolean;
  logout: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('kzn_products');
    return saved ? JSON.parse(saved) : mockProducts;
  });
  
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('kzn_cart');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('kzn_orders');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [quoteRequests, setQuoteRequests] = useState<QuoteRequest[]>(() => {
    const saved = localStorage.getItem('kzn_quotes');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [isAdmin, setIsAdmin] = useState(() => {
    return localStorage.getItem('kzn_admin') === 'true';
  });
  
  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem('kzn_products', JSON.stringify(products));
  }, [products]);
  
  useEffect(() => {
    localStorage.setItem('kzn_cart', JSON.stringify(cart));
  }, [cart]);
  
  useEffect(() => {
    localStorage.setItem('kzn_orders', JSON.stringify(orders));
  }, [orders]);
  
  useEffect(() => {
    localStorage.setItem('kzn_quotes', JSON.stringify(quoteRequests));
  }, [quoteRequests]);
  

  const refreshProducts = async () => {
    try {
      const { products: apiProducts } = await api.products();
      const categoryMap: Record<string, Product['category']> = {
        fabrics: 'fabrics',
        'genuine-leather': 'leather',
        'staples-fasteners': 'staples',
        'upholstery-tools': 'tools'
      };

      const mapped: Product[] = apiProducts.map((item: any) => ({
        id: String(item.product_id),
        name: item.name,
        price: Number(item.price),
        description: item.description || '',
        category: categoryMap[item.Category?.slug] || 'tools',
        image: item.image_url || mockProducts.find(p => p.name === item.name)?.image || '',
        stock: Number(item.stock_quantity || 0),
        featured: mockProducts.find(p => p.name === item.name)?.featured,
        onSale: mockProducts.find(p => p.name === item.name)?.onSale,
        salePrice: mockProducts.find(p => p.name === item.name)?.salePrice,
      }));

      if (mapped.length > 0) setProducts(mapped);
    } catch {
      // Keep the existing local data if the API is not running yet.
    }
  };

  useEffect(() => {
    refreshProducts();
  }, []);

  // Product management
  const updateProduct = (product: Product) => {
    setProducts(prev => prev.map(p => p.id === product.id ? product : p));
  };
  
  const addProduct = (product: Product) => {
    setProducts(prev => [...prev, product]);
  };
  
  const deleteProduct = (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
  };
  
  // Cart management
  const addToCart = (product: Product, quantity: number) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
  };
  
  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };
  
  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };
  
  const clearCart = () => {
    setCart([]);
  };
  
  const cartTotal = cart.reduce((total, item) => {
    const price = item.product.onSale && item.product.salePrice 
      ? item.product.salePrice 
      : item.product.price;
    return total + (price * item.quantity);
  }, 0);
  
  // Order management
  const createOrder = (orderData: Omit<Order, 'id' | 'createdAt'>) => {
    const newOrder: Order = {
      ...orderData,
      id: `ORD-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    setOrders(prev => [...prev, newOrder]);
    
    // Update product stock
    orderData.items.forEach(item => {
      const product = products.find(p => p.id === item.product.id);
      if (product) {
        updateProduct({ ...product, stock: product.stock - item.quantity });
      }
    });
    
    return newOrder;
  };
  
  const updateOrderStatus = (orderId: string, status: Order['status']) => {
    setOrders(prev =>
      prev.map(order =>
        order.id === orderId ? { ...order, status } : order
      )
    );
  };
  
  const markOrderPaid = (orderId: string) => {
    setOrders(prev =>
      prev.map(order =>
        order.id === orderId ? { ...order, isPaid: true, status: 'paid' } : order
      )
    );
  };
  
  // Quote management
  const createQuoteRequest = (quoteData: Omit<QuoteRequest, 'id' | 'createdAt' | 'status'>) => {
    const newQuote: QuoteRequest = {
      ...quoteData,
      id: `QTE-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'pending'
    };
    setQuoteRequests(prev => [...prev, newQuote]);
    return newQuote;
  };
  
  const updateQuotePrice = (quoteId: string, price: number) => {
    setQuoteRequests(prev =>
      prev.map(quote =>
        quote.id === quoteId ? { ...quote, quotedPrice: price, status: 'quoted' } : quote
      )
    );
  };
  
  const convertQuoteToOrder = (quoteId: string) => {
    const quote = quoteRequests.find(q => q.id === quoteId);
    if (quote) {
      createOrder({
        customerName: quote.customerName,
        email: quote.email,
        phone: quote.phone,
        address: '',
        items: quote.items,
        total: quote.quotedPrice || 0,
        status: 'pending',
        isPaid: false
      });
      setQuoteRequests(prev =>
        prev.map(q =>
          q.id === quoteId ? { ...q, status: 'converted' } : q
        )
      );
    }
  };
  
  // Auth
  const login = (password: string) => {
    // Simple demo password
    if (password === 'admin123') {
      setIsAdmin(true);
      localStorage.setItem('kzn_admin', 'true');
      return true;
    }
    return false;
  };
  
  const logout = () => {
    setIsAdmin(false);
    localStorage.removeItem('kzn_admin');
    clearAdminApiToken();
  };
  
  return (
    <AppContext.Provider
      value={{
        products,
        updateProduct,
        addProduct,
        deleteProduct,
        refreshProducts,
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartTotal,
        orders,
        createOrder,
        updateOrderStatus,
        markOrderPaid,
        quoteRequests,
        createQuoteRequest,
        updateQuotePrice,
        convertQuoteToOrder,
        isAdmin,
        login,
        logout
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
