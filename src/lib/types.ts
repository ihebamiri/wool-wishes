export type CategoryId = 'bags' | 'charms' | 'plushies' | 'accessories' | 'wearables' | 'home';

/** Name of a built-in illustration, shown when a product has no photo yet. */
export type ArtKey =
  | 'bag'
  | 'granny-bag'
  | 'cherry'
  | 'bunny'
  | 'daisy'
  | 'bow'
  | 'moon-star'
  | 'sunflower'
  | 'top'
  | 'heart-blanket'
  | 'bookmark'
  | 'yarn';

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  category: CategoryId;
  colors: string[];
  images: string[];
  art: ArtKey | null;
  /** null = unlimited / made to order */
  stock: number | null;
  made_to_order: boolean;
  featured: boolean;
  visible: boolean;
  created_at: string;
}

export type ProductInput = Omit<Product, 'id' | 'created_at'> & { id?: string };

export type OrderStatus = 'new' | 'confirmed' | 'crocheting' | 'ready' | 'delivered' | 'cancelled';

export type DeliveryMethod = 'pickup' | 'delivery';

export interface OrderItem {
  product_id: string | null;
  name: string;
  price: number;
  qty: number;
  color: string | null;
}

export interface Order {
  id: string;
  code: string;
  customer_name: string;
  phone: string;
  city: string;
  address: string;
  delivery_method: DeliveryMethod;
  note: string;
  status: OrderStatus;
  total: number;
  admin_note: string;
  items: OrderItem[];
  created_at: string;
}

export interface OrderInput {
  customer_name: string;
  phone: string;
  city: string;
  address: string;
  delivery_method: DeliveryMethod;
  note: string;
  items: { product_id: string; qty: number; color: string | null }[];
}

export interface TrackedOrder {
  code: string;
  status: OrderStatus;
  total: number;
  delivery_method: DeliveryMethod;
  created_at: string;
  items: { name: string; qty: number; color: string | null }[];
}

export type RequestStatus = 'new' | 'discussing' | 'accepted' | 'declined' | 'done';

export interface CustomRequest {
  id: string;
  name: string;
  phone: string;
  instagram: string;
  kind: string;
  idea: string;
  colors: string[];
  budget: string;
  deadline: string;
  image_url: string | null;
  status: RequestStatus;
  created_at: string;
}

export type CustomRequestInput = Omit<CustomRequest, 'id' | 'status' | 'created_at'>;
