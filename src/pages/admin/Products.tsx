import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, Loader, ProductVisual } from '../../components/Bits';
import { IconEdit, IconEye, IconEyeOff, IconSearch, IconStar } from '../../components/Icons';
import { money } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { CATEGORIES, categoryLabel } from '../../lib/shop';
import { store } from '../../lib/store';
import { useToast } from '../../lib/toast';
import type { Product, ProductInput } from '../../lib/types';
import { AdminHead, ConfirmButton } from './AdminLayout';

export const toInput = (p: Product): ProductInput => ({
  id: p.id,
  name: p.name,
  slug: p.slug,
  description: p.description,
  price: p.price,
  category: p.category,
  colors: p.colors,
  images: p.images,
  art: p.art,
  stock: p.stock,
  made_to_order: p.made_to_order,
  featured: p.featured,
  visible: p.visible,
});

export default function Products() {
  const { data, setData, loading, error } = useLoad(() => store.listProducts({ includeHidden: true }), []);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const toast = useToast();

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data ?? []).filter((p) => (cat === 'all' || p.category === cat) && (!needle || p.name.toLowerCase().includes(needle)));
  }, [data, q, cat]);

  const quick = async (p: Product, change: Partial<Product>, msg: string) => {
    const before = data;
    setData((l) => l?.map((x) => (x.id === p.id ? { ...x, ...change } : x)) ?? null);
    try {
      await store.saveProduct(toInput({ ...p, ...change }));
      toast(msg);
    } catch (e) {
      setData(before);
      toast(e instanceof Error ? e.message : 'Could not save', 'bad');
    }
  };

  const remove = async (p: Product) => {
    try {
      await store.deleteProduct(p.id);
      setData((l) => l?.filter((x) => x.id !== p.id) ?? null);
      toast(`${p.name} deleted`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not delete', 'bad');
    }
  };

  return (
    <>
      <AdminHead title="Products" sub="Add new creations, update stock and hide what’s not for sale.">
        <Link className="btn btn--ink btn--sm" to="/admin/products/new">
          + New product
        </Link>
      </AdminHead>

      <div className="admin-tools">
        <div className="chips admin-chips">
          <button className="chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>
            All <span className="chip__count">{data?.length ?? 0}</span>
          </button>
          {CATEGORIES.map((c) => (
            <button key={c.id} className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
        <div className="searchbar admin-search">
          <input placeholder="search products…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
          <span className="searchbar__icon" aria-hidden="true">
            <IconSearch />
          </span>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : error ? (
        <p className="alert">{error}</p>
      ) : list.length === 0 ? (
        <Empty title="No products yet" art="yarn" action={<Link className="btn btn--ink" to="/admin/products/new">Add the first one</Link>}>
          Time to show the world your creations!
        </Empty>
      ) : (
        <ul className="plist">
          {list.map((p) => (
            <li key={p.id} className={`prow ${p.visible ? '' : 'is-hidden'}`} data-cat={p.category}>
              <Link to={`/admin/products/${p.id}`} className="prow__thumb">
                <ProductVisual image={p.images[0]} art={p.art} colors={p.colors} alt="" />
              </Link>
              <div className="prow__info">
                <Link to={`/admin/products/${p.id}`} className="prow__name">
                  {p.name}
                </Link>
                <span className="prow__meta">
                  <span className="mono">{money(p.price)}</span>
                  <span className="muted">{categoryLabel(p.category)}</span>
                  {p.made_to_order ? (
                    <span className="badge badge--sky">made to order</span>
                  ) : p.stock === 0 ? (
                    <span className="badge badge--danger">sold out</span>
                  ) : (
                    <span className={`badge ${p.stock !== null && p.stock <= 1 ? 'badge--butter' : 'badge--milk'}`}>
                      {p.stock === null ? '∞' : p.stock} in stock
                    </span>
                  )}
                  {!p.visible && <span className="badge badge--milk">hidden</span>}
                </span>
              </div>
              <div className="prow__actions">
                <button
                  className={`icon-btn prow__star ${p.featured ? 'is-on' : ''}`}
                  aria-pressed={p.featured}
                  title={p.featured ? 'Featured on the home page' : 'Feature on the home page'}
                  onClick={() => quick(p, { featured: !p.featured }, p.featured ? 'Removed from home page' : 'Featured on home page ✿')}
                >
                  <IconStar />
                </button>
                <button
                  className="icon-btn"
                  title={p.visible ? 'Hide from shop' : 'Show in shop'}
                  onClick={() => quick(p, { visible: !p.visible }, p.visible ? 'Hidden from the shop' : 'Visible in the shop')}
                >
                  {p.visible ? <IconEye /> : <IconEyeOff />}
                </button>
                <Link className="icon-btn" to={`/admin/products/${p.id}`} title="Edit">
                  <IconEdit />
                </Link>
                <ConfirmButton onConfirm={() => remove(p)} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
