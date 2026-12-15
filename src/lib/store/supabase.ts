import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { compressImage } from '../format';
import type { CustomRequest, Order, OrderItem, Product, TrackedOrder } from '../types';
import { StoreError, type AdminUser, type Store } from './types';

/**
 * Real back end: Supabase (Postgres + Auth + Storage).
 * Security lives in the database (see supabase/schema.sql): row level security
 * lets visitors read visible products only, and orders go through the
 * place_order() function, which checks prices and stock on the server.
 */
export function createSupabaseStore(url: string, key: string): Store {
  const sb: SupabaseClient = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true },
  });

  const fail = (error: { message: string } | null, fallback = 'Something went wrong') => {
    if (error) throw new StoreError(error.message || fallback);
  };

  const BUCKETS = { products: 'product-images', inspiration: 'inspiration' } as const;

  const pathFromPublicUrl = (bucket: string, publicUrl: string) => {
    const marker = `/storage/v1/object/public/${bucket}/`;
    const i = publicUrl.indexOf(marker);
    return i === -1 ? null : decodeURIComponent(publicUrl.slice(i + marker.length));
  };

  async function isAdmin(userId: string) {
    const { data, error } = await sb.from('admins').select('user_id').eq('user_id', userId).maybeSingle();
    if (error) return false;
    return !!data;
  }

  return {
    mode: 'supabase',

    async listProducts(opts) {
      let q = sb.from('products').select('*').order('created_at', { ascending: false });
      if (!opts?.includeHidden) q = q.eq('visible', true);
      const { data, error } = await q;
      fail(error);
      return (data ?? []).map(toProduct);
    },

    async getProduct(slug) {
      const { data, error } = await sb.from('products').select('*').eq('slug', slug).maybeSingle();
      fail(error);
      return data ? toProduct(data) : null;
    },

    async saveProduct(input) {
      const { id, ...row } = input;
      const query = id
        ? sb.from('products').update(row).eq('id', id).select().single()
        : sb.from('products').insert(row).select().single();
      const { data, error } = await query;
      if (error?.code === '23505') throw new StoreError('Another product already uses this link name (slug).');
      fail(error);
      return toProduct(data);
    },

    async deleteProduct(id) {
      const { data } = await sb.from('products').select('images').eq('id', id).maybeSingle();
      const { error } = await sb.from('products').delete().eq('id', id);
      fail(error);
      const paths = ((data?.images as string[] | undefined) ?? [])
        .map((u) => pathFromPublicUrl(BUCKETS.products, u))
        .filter((p): p is string => !!p);
      if (paths.length) await sb.storage.from(BUCKETS.products).remove(paths);
    },

    async uploadImage(file, folder) {
      const blob = await compressImage(file, folder === 'products' ? 1200 : 1000, 0.82);
      const bucket = BUCKETS[folder];
      const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.webp`;
      const { error } = await sb.storage.from(bucket).upload(path, blob, { contentType: 'image/webp', upsert: false });
      fail(error, 'Upload failed');
      return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    },

    async removeImages(urls) {
      const paths = urls.map((u) => pathFromPublicUrl(BUCKETS.products, u)).filter((p): p is string => !!p);
      if (paths.length) await sb.storage.from(BUCKETS.products).remove(paths);
    },

    async placeOrder(input) {
      const { data, error } = await sb.rpc('place_order', { p_order: input });
      fail(error, 'Could not place the order');
      return { code: data as string };
    },

    async trackOrder(code, phone) {
      const { data, error } = await sb.rpc('track_order', { p_code: code.trim(), p_phone: phone });
      fail(error);
      return (data as TrackedOrder | null) ?? null;
    },

    async listOrders() {
      const { data, error } = await sb
        .from('orders')
        .select('*, order_items(product_id, name, price, qty, color)')
        .order('created_at', { ascending: false });
      fail(error);
      return (data ?? []).map((o: Record<string, unknown>) => {
        const { order_items, ...rest } = o as { order_items: OrderItem[] } & Record<string, unknown>;
        return { ...(rest as unknown as Order), total: Number(rest.total), items: (order_items ?? []).map((i) => ({ ...i, price: Number(i.price) })) };
      });
    },

    async updateOrder(id, patch) {
      const { error } = await sb.from('orders').update(patch).eq('id', id);
      fail(error);
    },

    async deleteOrder(id) {
      const { error } = await sb.from('orders').delete().eq('id', id);
      fail(error);
    },

    async submitCustomRequest(input) {
      const { error } = await sb.from('custom_requests').insert(input);
      fail(error, 'Could not send your request');
    },

    async listCustomRequests() {
      const { data, error } = await sb.from('custom_requests').select('*').order('created_at', { ascending: false });
      fail(error);
      return (data ?? []) as CustomRequest[];
    },

    async updateCustomRequest(id, patch) {
      const { error } = await sb.from('custom_requests').update(patch).eq('id', id);
      fail(error);
    },

    async deleteCustomRequest(id) {
      const { data } = await sb.from('custom_requests').select('image_url').eq('id', id).maybeSingle();
      const { error } = await sb.from('custom_requests').delete().eq('id', id);
      fail(error);
      const path = data?.image_url ? pathFromPublicUrl(BUCKETS.inspiration, data.image_url as string) : null;
      if (path) await sb.storage.from(BUCKETS.inspiration).remove([path]);
    },

    async getAdmin(): Promise<AdminUser | null> {
      const { data } = await sb.auth.getSession();
      const user = data.session?.user;
      if (!user) return null;
      return (await isAdmin(user.id)) ? { email: user.email ?? '' } : null;
    },

    async signIn(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw new StoreError(error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message);
      if (!(await isAdmin(data.user.id))) {
        await sb.auth.signOut();
        throw new StoreError('This account is not an admin.');
      }
      return { email: data.user.email ?? email };
    },

    async signOut() {
      await sb.auth.signOut();
    },
  };
}

function toProduct(row: Record<string, unknown>): Product {
  return {
    ...(row as unknown as Product),
    price: Number(row.price),
    colors: (row.colors as string[] | null) ?? [],
    images: (row.images as string[] | null) ?? [],
  };
}
