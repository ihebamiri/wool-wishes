import { SEED_ORDERS, SEED_PRODUCTS, SEED_REQUESTS } from '../seed';
import { blobToDataUrl, compressImage, digitsOnly } from '../format';
import type { CustomRequest, Order, Product } from '../types';
import { StoreError, type Store } from './types';

/**
 * Demo back end: everything is saved in this browser (localStorage).
 * Used automatically when no Supabase keys are configured, so the site
 * can be previewed and played with before the real database exists.
 */
export const DEMO_PASSWORD = 'meow';

const KEYS = {
  products: 'ww.demo.products',
  orders: 'ww.demo.orders',
  requests: 'ww.demo.requests',
  admin: 'ww.demo.admin',
};

function read<T>(key: string, seed: T): T {
  const raw = localStorage.getItem(key);
  if (!raw) {
    write(key, seed);
    return structuredClone(seed);
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return structuredClone(seed);
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new StoreError('Demo storage is full — remove a few photos. (This limit disappears once Supabase is connected.)');
  }
}

const wait = (ms = 140) => new Promise((r) => setTimeout(r, ms));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const orderCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `WW-${s}`;
};

const products = () => read<Product[]>(KEYS.products, SEED_PRODUCTS);
const orders = () => read<Order[]>(KEYS.orders, SEED_ORDERS);
const requests = () => read<CustomRequest[]>(KEYS.requests, SEED_REQUESTS);

export const localStore: Store = {
  mode: 'demo',

  async listProducts(opts) {
    await wait();
    const all = products().sort((a, b) => b.created_at.localeCompare(a.created_at));
    return opts?.includeHidden ? all : all.filter((p) => p.visible);
  },

  async getProduct(slug) {
    await wait();
    return products().find((p) => p.slug === slug && p.visible) ?? products().find((p) => p.slug === slug) ?? null;
  },

  async saveProduct(input) {
    await wait();
    const list = products();
    if (list.some((p) => p.slug === input.slug && p.id !== input.id)) {
      throw new StoreError('Another product already uses this link name (slug).');
    }
    if (input.id) {
      const i = list.findIndex((p) => p.id === input.id);
      if (i === -1) throw new StoreError('Product not found');
      list[i] = { ...list[i], ...input, id: list[i].id };
      write(KEYS.products, list);
      return list[i];
    }
    const created: Product = { ...input, id: uid(), created_at: new Date().toISOString() };
    write(KEYS.products, [created, ...list]);
    return created;
  },

  async deleteProduct(id) {
    await wait();
    write(KEYS.products, products().filter((p) => p.id !== id));
  },

  async uploadImage(file) {
    const blob = await compressImage(file, 900, 0.78);
    return blobToDataUrl(blob);
  },

  async removeImages() {
    // demo photos live inside the product data itself, nothing else to clean up
  },

  async placeOrder(input) {
    await wait(400);
    if (!input.items.length) throw new StoreError('Your basket is empty.');
    const list = products();
    const items = input.items.map((it) => {
      const p = list.find((x) => x.id === it.product_id && x.visible);
      if (!p) throw new StoreError('One of the items is no longer available.');
      if (p.stock !== null && p.stock < it.qty) {
        throw new StoreError(p.stock === 0 ? `“${p.name}” just sold out.` : `Only ${p.stock} “${p.name}” left.`);
      }
      return { p, it };
    });
    for (const { p, it } of items) if (p.stock !== null) p.stock -= it.qty;
    write(KEYS.products, list);

    const order: Order = {
      id: uid(),
      code: orderCode(),
      customer_name: input.customer_name.trim(),
      phone: input.phone.trim(),
      city: input.city.trim(),
      address: input.address.trim(),
      delivery_method: input.delivery_method,
      note: input.note.trim(),
      status: 'new',
      admin_note: '',
      total: items.reduce((s, { p, it }) => s + p.price * it.qty, 0),
      items: items.map(({ p, it }) => ({ product_id: p.id, name: p.name, price: p.price, qty: it.qty, color: it.color })),
      created_at: new Date().toISOString(),
    };
    write(KEYS.orders, [order, ...orders()]);
    return { code: order.code };
  },

  async trackOrder(code, phone) {
    await wait(300);
    const o = orders().find(
      // last 8 digits, so "+216 20 111 222" matches "20111222"
      (x) => x.code.toUpperCase() === code.trim().toUpperCase() && digitsOnly(x.phone).slice(-8) === digitsOnly(phone).slice(-8),
    );
    if (!o) return null;
    return {
      code: o.code,
      status: o.status,
      total: o.total,
      delivery_method: o.delivery_method,
      created_at: o.created_at,
      items: o.items.map((i) => ({ name: i.name, qty: i.qty, color: i.color })),
    };
  },

  async listOrders() {
    await wait();
    return orders().sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async updateOrder(id, patch) {
    await wait(80);
    const list = orders();
    const o = list.find((x) => x.id === id);
    if (!o) throw new StoreError('Order not found');
    Object.assign(o, patch);
    write(KEYS.orders, list);
  },

  async deleteOrder(id) {
    await wait(80);
    write(KEYS.orders, orders().filter((o) => o.id !== id));
  },

  async submitCustomRequest(input) {
    await wait(400);
    const req: CustomRequest = { ...input, id: uid(), status: 'new', created_at: new Date().toISOString() };
    write(KEYS.requests, [req, ...requests()]);
  },

  async listCustomRequests() {
    await wait();
    return requests().sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async updateCustomRequest(id, patch) {
    await wait(80);
    const list = requests();
    const r = list.find((x) => x.id === id);
    if (!r) throw new StoreError('Request not found');
    Object.assign(r, patch);
    write(KEYS.requests, list);
  },

  async deleteCustomRequest(id) {
    await wait(80);
    write(KEYS.requests, requests().filter((r) => r.id !== id));
  },

  async getAdmin() {
    const email = localStorage.getItem(KEYS.admin);
    return email ? { email } : null;
  },

  async signIn(email, password) {
    await wait(300);
    if (password !== DEMO_PASSWORD) throw new StoreError('Wrong password (demo mode password is “meow”).');
    const e = email.trim() || 'admin@demo';
    localStorage.setItem(KEYS.admin, e);
    return { email: e };
  },

  async signOut() {
    localStorage.removeItem(KEYS.admin);
  },
};

export function resetDemoData() {
  Object.values(KEYS).forEach((k) => k !== KEYS.admin && localStorage.removeItem(k));
}
