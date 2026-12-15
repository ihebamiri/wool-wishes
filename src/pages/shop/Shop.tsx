import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Frog } from '../../art/Critters';
import { Empty, Loader } from '../../components/Bits';
import { IconSearch } from '../../components/Icons';
import { ProductCard, isSoldOut } from '../../components/ProductCard';
import { useDocumentTitle, useLoad } from '../../lib/hooks';
import { CATEGORIES } from '../../lib/shop';
import { store } from '../../lib/store';

type Sort = 'new' | 'low' | 'high';

export default function Shop() {
  useDocumentTitle('Shop');
  const [params, setParams] = useSearchParams();
  const cat = params.get('c') ?? 'all';
  const q = params.get('q') ?? '';
  const sort = (params.get('sort') as Sort) ?? 'new';
  const { data, loading, error } = useLoad(() => store.listProducts(), []);

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all' || (key === 'sort' && value === 'new')) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    (data ?? []).forEach((p) => m.set(p.category, (m.get(p.category) ?? 0) + 1));
    return m;
  }, [data]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = (data ?? []).filter(
      (p) =>
        (cat === 'all' || p.category === cat) &&
        (!needle || p.name.toLowerCase().includes(needle) || p.description.toLowerCase().includes(needle) || p.colors.some((c) => c.toLowerCase().includes(needle))),
    );
    out.sort((a, b) => {
      // sold-out pieces sink to the bottom
      const s = Number(isSoldOut(a)) - Number(isSoldOut(b));
      if (s) return s;
      if (sort === 'low') return a.price - b.price;
      if (sort === 'high') return b.price - a.price;
      return b.created_at.localeCompare(a.created_at);
    });
    return out;
  }, [data, cat, q, sort]);

  const current = CATEGORIES.find((c) => c.id === cat);

  return (
    <div className="page shop">
      <header className="shop__head">
        <div>
          <span className="eyebrow">C:\wool_wishes\{current ? current.file : 'all'}</span>
          <h1 className="shop__title">
            {current ? current.label : 'All creations'}
            <span className="shop__count mono">{loading ? '…' : list.length}</span>
          </h1>
          <p className="muted">{current ? current.blurb : 'Every little thing that came off the hook — pick your favourites.'}</p>
        </div>
        <Frog className="shop__frog" accessory="daisy" />
      </header>

      <div className="shop__tools">
        <form className="searchbar shop__search" role="search" onSubmit={(e) => e.preventDefault()}>
          <label className="sr-only" htmlFor="shop-search">
            Search creations
          </label>
          <input id="shop-search" type="search" placeholder="search… cherry, bag, pink" value={q} onChange={(e) => set('q', e.target.value)} />
          <span className="searchbar__icon" aria-hidden="true">
            <IconSearch />
          </span>
        </form>
        <label className="shop__sort">
          <span className="sr-only">Sort by</span>
          <select className="select" value={sort} onChange={(e) => set('sort', e.target.value)}>
            <option value="new">Newest first</option>
            <option value="low">Price: low → high</option>
            <option value="high">Price: high → low</option>
          </select>
        </label>
      </div>

      <div className="chips shop__chips" role="toolbar" aria-label="Categories">
        <button className="chip" aria-pressed={cat === 'all'} onClick={() => set('c', null)}>
          All <span className="chip__count">{data?.length ?? 0}</span>
        </button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className="chip" aria-pressed={cat === c.id} onClick={() => set('c', c.id)}>
            {c.label} <span className="chip__count">{counts.get(c.id) ?? 0}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <Loader />
      ) : error ? (
        <p className="alert">Could not load the shop: {error}</p>
      ) : list.length === 0 ? (
        <Empty
          title="Nothing here… yet"
          action={
            <button className="btn btn--milk" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Show everything
            </button>
          }
        >
          The cat looked everywhere. Try another word, or ask for a custom piece!
        </Empty>
      ) : (
        <div className="grid-products">
          {list.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
