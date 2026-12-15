import type {
  CustomRequest,
  CustomRequestInput,
  Order,
  OrderInput,
  OrderStatus,
  Product,
  ProductInput,
  RequestStatus,
  TrackedOrder,
} from '../types';

export interface AdminUser {
  email: string;
}

/** Everything the site needs from the back end. Two implementations: demo (browser) and Supabase. */
export interface Store {
  mode: 'demo' | 'supabase';

  // catalog
  listProducts(opts?: { includeHidden?: boolean }): Promise<Product[]>;
  getProduct(slug: string): Promise<Product | null>;
  saveProduct(input: ProductInput): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  uploadImage(file: File, folder: 'products' | 'inspiration'): Promise<string>;
  /** Deletes product photos that no product uses any more (replaced, removed or never saved). */
  removeImages(urls: string[]): Promise<void>;

  // orders
  placeOrder(input: OrderInput): Promise<{ code: string }>;
  trackOrder(code: string, phone: string): Promise<TrackedOrder | null>;
  listOrders(): Promise<Order[]>;
  updateOrder(id: string, patch: { status?: OrderStatus; admin_note?: string }): Promise<void>;
  deleteOrder(id: string): Promise<void>;

  // custom requests
  submitCustomRequest(input: CustomRequestInput): Promise<void>;
  listCustomRequests(): Promise<CustomRequest[]>;
  updateCustomRequest(id: string, patch: { status: RequestStatus }): Promise<void>;
  deleteCustomRequest(id: string): Promise<void>;

  // admin auth
  getAdmin(): Promise<AdminUser | null>;
  signIn(email: string, password: string): Promise<AdminUser>;
  signOut(): Promise<void>;
}

export class StoreError extends Error {}
