import { Link } from 'react-router-dom';
import { Frog } from '../../art/Critters';
import { Loader, ProductVisual, Window } from '../../components/Bits';
import { money, timeAgo } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { orderStatusLabel } from '../../lib/shop';
import { store } from '../../lib/store';
import { AdminHead } from './AdminLayout';
import { StatusBadge } from './Orders';

export default function Dashboard() {
  const { data, loading, error } = useLoad(async () => {
    const [orders, products, requests] = await Promise.all([
      store.listOrders(),
      store.listProducts({ includeHidden: true }),
      store.listCustomRequests(),
    ]);
    return { orders, products, requests };
  }, []);

  if (loading) return <Loader />;
  if (error || !data) return <p className="alert">{error}</p>;

  const { orders, products, requests } = data;
  const now = new Date();
  const thisMonth = orders.filter((o) => {
    const d = new Date(o.created_at);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && o.status !== 'cancelled';
  });
  const newOrders = orders.filter((o) => o.status === 'new');
  const toMake = orders.filter((o) => o.status === 'confirmed' || o.status === 'crocheting');
  const newWishes = requests.filter((r) => r.status === 'new');
  const lowStock = products.filter((p) => !p.made_to_order && p.stock !== null && p.stock <= 1);

  const stats = [
    { label: 'new orders', value: newOrders.length, tone: 'pink', to: '/admin/orders?s=new' },
    { label: 'to crochet', value: toMake.length, tone: 'butter', to: '/admin/orders?s=crocheting' },
    { label: 'this month', value: money(thisMonth.reduce((s, o) => s + o.total, 0)), tone: 'matcha', to: '/admin/orders' },
    { label: 'new wishes', value: newWishes.length, tone: 'sky', to: '/admin/requests' },
  ];

  return (
    <>
      <AdminHead title="Overview" sub={`${now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · here's what's happening in the lab`}>
        <Link className="btn btn--ink btn--sm" to="/admin/products/new">
          + New product
        </Link>
      </AdminHead>

      <div className="stats">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className={`stat stat--${s.tone}`}>
            <span className="stat__value">{s.value}</span>
            <span className="stat__label mono">{s.label}</span>
          </Link>
        ))}
      </div>

      <div className="dash-grid">
        <Window title="latest_orders.log" className="dash-orders">
          {orders.length === 0 ? (
            <div className="dash-empty">
              <Frog className="dash-empty__frog" />
              <p className="muted">No orders yet — share the shop link on Instagram!</p>
            </div>
          ) : (
            <ul className="mini-list">
              {orders.slice(0, 6).map((o) => (
                <li key={o.id}>
                  <Link to={`/admin/orders?open=${o.id}`} className="mini-row">
                    <span className="mini-row__main">
                      <strong>{o.customer_name}</strong>
                      <span className="muted mono">
                        {o.code} · {timeAgo(o.created_at)}
                      </span>
                    </span>
                    <span className="mini-row__side">
                      <span className="mono">{money(o.total)}</span>
                      <StatusBadge status={o.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link to="/admin/orders" className="backlink" style={{ marginTop: 14, marginBottom: 0 }}>
            all orders →
          </Link>
        </Window>

        <div className="dash-side">
          <Window title="running_low.txt" tone="butter">
            {lowStock.length === 0 ? (
              <p className="muted">Everything is well stocked ✿</p>
            ) : (
              <ul className="mini-list">
                {lowStock.map((p) => (
                  <li key={p.id}>
                    <Link to={`/admin/products/${p.id}`} className="mini-row">
                      <span className="mini-thumb">
                        <ProductVisual image={p.images[0]} art={p.art} colors={p.colors} alt="" />
                      </span>
                      <span className="mini-row__main">
                        <strong>{p.name}</strong>
                        <span className="muted">{p.stock === 0 ? 'sold out' : 'last one'}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Window>

          <Window title="wishes.inbox" tone="sky">
            {requests.length === 0 ? (
              <p className="muted">No custom requests yet.</p>
            ) : (
              <ul className="mini-list">
                {requests.slice(0, 3).map((r) => (
                  <li key={r.id}>
                    <Link to="/admin/requests" className="mini-row">
                      <span className="mini-row__main">
                        <strong>
                          {r.name} · {r.kind}
                        </strong>
                        <span className="muted mini-row__clip">{r.idea}</span>
                      </span>
                      {r.status === 'new' && <span className="badge badge--pink">new</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Window>
        </div>
      </div>

      <p className="dash-foot hand">
        {newOrders.length > 0
          ? `${newOrders.length} ${newOrders.length === 1 ? 'person is' : 'people are'} waiting for your call — ${orderStatusLabel('new').toLowerCase()} orders first!`
          : 'All caught up. Time for a matcha break ♡'}
      </p>
    </>
  );
}
