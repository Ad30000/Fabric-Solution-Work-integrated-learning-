export interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  category: 'fabrics' | 'leather' | 'staples' | 'tools';
  image: string;
  stock: number;
  featured?: boolean;
  onSale?: boolean;
  salePrice?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
  id: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  items: CartItem[];
  total: number;
  status: 'pending' | 'paid' | 'shipped' | 'out-for-delivery' | 'delivered';
  createdAt: string;
  isPaid: boolean;
}

export interface QuoteRequest {
  id: string;
  customerName: string;
  email: string;
  phone: string;
  message: string;
  items: CartItem[];
  status: 'pending' | 'quoted' | 'converted';
  createdAt: string;
  quotedPrice?: number;
}

export type OrderStatus = Order['status'];
