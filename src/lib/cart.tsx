import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { money } from './format';
import type { ArtKey, Product } from './types';

export interface CartLine {
  key: string;
  productId: string;
  slug: string;
  name: string;
  price: number;
  color: string | null;
  qty: number;
  image: string | null;
  art: ArtKey | null;
  colors: string[];
  max: number | null;
}

interface CartApi {
  lines: CartLine[];
  count: number;
  total: number;
  add(p: Product, color: string | null, qty?: number): number;
  setQty(key: string, qty: number): void;
  remove(key: string): void;
  clear(): void;
  sync(products: Product[]): string[];
  room(key: string): number;
  bump: number;
}

const CartContext = createContext<CartApi | null>(null);
const STORAGE_KEY = 'ww.basket';

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as CartLine[];
    } catch {
      return [];
    }
  });
  // increments on every add → lets the header wiggle the basket
  const [bump, setBump] = useState(0);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines]);

  const linesRef = useRef(lines);
  linesRef.current = lines;

  /** Adds to the basket and returns how many were really added (0 = no stock left for it). */
  const add = useCallback((p: Product, color: string | null, qty = 1) => {
    const key = `${p.id}::${color ?? ''}`;
    const max = p.made_to_order ? null : p.stock;
    const capFor = (list: CartLine[]) => {
      // every colour of the same piece shares its stock; made-to-order pieces stop at 20
      const used = list.filter((l) => l.productId === p.id && (max !== null || l.key === key)).reduce((s, l) => s + l.qty, 0);
      return Math.max(0, (max ?? 20) - used);
    };
    const added = Math.min(qty, capFor(linesRef.current));
    if (added <= 0) return 0;
    setLines((prev) => {
      const room = Math.min(qty, capFor(prev));
      if (room <= 0) return prev;
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) => (l.key === key ? { ...l, qty: l.qty + room } : l));
      }
      return [
        ...prev,
        {
          key,
          productId: p.id,
          slug: p.slug,
          name: p.name,
          price: p.price,
          color,
          qty: room,
          image: p.images[0] ?? null,
          art: p.art,
          colors: p.colors,
          max,
        },
      ];
    });
    setBump((b) => b + 1);
    return added;
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        const others = prev.filter((x) => x.productId === l.productId && x.key !== key).reduce((s, x) => s + x.qty, 0);
        const cap = l.max === null ? 20 : l.max - others;
        return { ...l, qty: Math.max(1, Math.min(qty, cap)) };
      }),
    );
  }, []);

  const remove = useCallback((key: string) => setLines((prev) => prev.filter((l) => l.key !== key)), []);
  const clear = useCallback(() => setLines([]), []);

  /**
   * Re-check the basket against the live catalog: stock may have dropped,
   * prices may have changed, pieces may be hidden or deleted since they were added.
   * Returns short notes for anything that changed.
   */
  const sync = useCallback((products: Product[]) => {
    const byId = new Map(products.map((p) => [p.id, p]));
    const left = new Map<string, number>(); // stock still free per product (several colours share it)
    const notes: string[] = [];
    const next: CartLine[] = [];
    for (const l of linesRef.current) {
      const p = byId.get(l.productId);
      if (!p || !p.visible) {
        notes.push(`${l.name} is no longer available`);
        continue;
      }
      const max = p.made_to_order ? null : p.stock;
      const free = max === null ? 20 : (left.get(p.id) ?? max);
      if (free <= 0) {
        notes.push(`${p.name} just sold out`);
        continue;
      }
      const qty = Math.min(l.qty, free);
      if (qty < l.qty) notes.push(`only ${free} ${p.name} left`);
      if (p.price !== l.price) notes.push(`${p.name} is now ${money(p.price)}`);
      if (max !== null) left.set(p.id, free - qty);
      next.push({ ...l, slug: p.slug, name: p.name, price: p.price, image: p.images[0] ?? null, art: p.art, colors: p.colors, max, qty });
    }
    const changed =
      next.length !== linesRef.current.length ||
      next.some((n, i) => {
        const o = linesRef.current[i];
        return n.qty !== o.qty || n.price !== o.price || n.max !== o.max || n.name !== o.name || n.image !== o.image;
      });
    if (changed) setLines(next);
    return notes;
  }, []);

  /** How many more of this line can still be added (other colours of the same piece share the stock). */
  const room = useCallback(
    (key: string) => {
      const l = lines.find((x) => x.key === key);
      if (!l) return 0;
      if (l.max === null) return 20 - l.qty;
      const others = lines.filter((x) => x.productId === l.productId && x.key !== key).reduce((s, x) => s + x.qty, 0);
      return l.max - others - l.qty;
    },
    [lines],
  );

  const api = useMemo<CartApi>(
    () => ({
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      total: lines.reduce((s, l) => s + l.qty * l.price, 0),
      add,
      setQty,
      remove,
      clear,
      sync,
      room,
      bump,
    }),
    [lines, add, setQty, remove, clear, sync, room, bump],
  );

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
