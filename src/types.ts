export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  origin: string;
  description: string;
  priceLkr: number;
  imageUrl: string;
  stock: number;
  featured: boolean;
  brewGuide: string;
};

export type ProductDraft = Omit<Product, 'id'> & { id?: string };

export type CartLine = {
  product: Product;
  quantity: number;
};

export type CustomerDetails = {
  customerName: string;
  phone: string;
  address: string;
  city?: string;
};

export type OrderStatus = 'Received' | 'Preparing' | 'Delivered';

export type OrderSummary = {
  id: string;
  createdAt: string;
  customerName: string;
  items: CartLine[];
  subtotalLkr: number;
  deliveryLkr: number;
  totalLkr: number;
  status: OrderStatus;
  paymentMethod?: 'Cash on delivery';
};

export type BackendMode = 'loading' | 'connected' | 'demo' | 'error';
