import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Empty, Loader } from '../../components/Bits';
import { IconChat, IconPhone, IconSearch } from '../../components/Icons';
import { dateTime, digitsOnly, money, timeAgo } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { ORDER_STATUSES, orderStatusLabel } from '../../lib/shop';
import { store } from '../../lib/store';
import { useToast } from '../../lib/toast';
import type { Order, OrderStatus } from '../../lib/types';
import { AdminHead, ConfirmButton, useAdmin } from './AdminLayout';

const TONES: Record<OrderStatus, string> = {
  new: 'pink',
  confirmed: 'sky',
  crocheting: 'butter',
  ready: 'lilac',
  delivered: 'ink',
  cancelled: 'milk',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge badge--${TONES[status]}`}>{orderStatusLabel(status)}</span>;
}

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  new: 'confirmed',
  confirmed: 'crocheting',
  crocheting: 'ready',
  ready: 'delivered',
};

/** Tunisian numbers are 8 digits: add the country code for WhatsApp links. */
const waLink = (phone: string) => {
  const d = digitsOnly(phone);
  return `https://wa.me/${d.length === 8 ? '216' + d : d}`;
};

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const filter = (params.get('s') ?? (params.get('open') ? 'all' : 'active')) as OrderStatus | 'all' | 'active';
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(params.get('open'));
  const { data, setData, loading, error } = useLoad(() => store.listOrders(), []);
  const toast = useToast();
  const { refreshBadges } = useAdmin();

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    (data ?? []).forEach((o) => m.set(o.status, (m.get(o.status) ?? 0) + 1));
    return m;
  }, [data]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data ?? []).filter((o) => {
      const okStatus =
        filter === 'all' ? true : filter === 'active' ? !['delivered', 'cancelled'].includes(o.status) : o.status === filter;
      const okSearch =
        !needle ||
        o.customer_name.toLowerCase().includes(needle) ||
        o.code.toLowerCase().includes(needle) ||
        digitsOnly(o.phone).includes(digitsOnly(needle) || '§') ||
        o.city.toLowerCase().includes(needle);
      return okStatus && okSearch;
    });
  }, [data, filter, q]);

  const patch = async (o: Order, change: Partial<Pick<Order, 'status' | 'admin_note'>>, msg?: string) => {
    const before = data;
    setData((list) => list?.map((x) => (x.id === o.id ? { ...x, ...change } : x)) ?? null);
    try {
      await store.updateOrder(o.id, change);
      if (msg) toast(msg);
      refreshBadges();
    } catch (e) {
      setData(before);
      toast(e instanceof Error ? e.message : 'Could not save', 'bad');
    }
  };

  const remove = async (o: Order) => {
    try {
      await store.deleteOrder(o.id);
      setData((list) => list?.filter((x) => x.id !== o.id) ?? null);
      toast(`Order ${o.code} deleted`);
      refreshBadges();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not delete', 'bad');
    }
  };

  const setFilter = (s: string) => {
    const next = new URLSearchParams(params);
    next.set('s', s);
    next.delete('open');
    setParams(next, { replace: true });
  };

  const active = (data ?? []).filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;

  return (
    <>
      <AdminHead title="Orders" sub="Call or message each new customer, then move the order along." />

      <div className="admin-tools">
        <div className="chips admin-chips" role="toolbar" aria-label="Filter orders">
          <button className="chip" aria-pressed={filter === 'active'} onClick={() => setFilter('active')}>
            To do <span className="chip__count">{active}</span>
          </button>
          {ORDER_STATUSES.map((s) => (
            <button key={s.id} className="chip" aria-pressed={filter === s.id} onClick={() => setFilter(s.id)}>
              {s.label} <span className="chip__count">{counts.get(s.id) ?? 0}</span>
            </button>
          ))}
          <button className="chip" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
            All <span className="chip__count">{data?.length ?? 0}</span>
          </button>
        </div>
        <div className="searchbar admin-search">
          <input placeholder="name, code, phone…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" />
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
        <Empty title="No orders here" art="cat">
          {filter === 'active' ? 'Nothing waiting — enjoy a cozy crochet session!' : 'Try another filter.'}
        </Empty>
      ) : (
        <div className="orders">
          {list.map((o) => {
            const isOpen = open === o.id;
            const next = NEXT[o.status];
            return (
              <article key={o.id} className={`order ${isOpen ? 'is-open' : ''}`} data-status={o.status}>
                <button className="order__head" onClick={() => setOpen(isOpen ? null : o.id)} aria-expanded={isOpen}>
                  <span className="order__who">
                    <strong>{o.customer_name}</strong>
                    <span className="mono muted">
                      {o.code} · {timeAgo(o.created_at)}
                    </span>
                  </span>
                  <span className="order__what muted">
                    {o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                  </span>
                  <span className="order__side">
                    <span className="mono order__total">{money(o.total)}</span>
                    <StatusBadge status={o.status} />
                    <span className="order__chev" aria-hidden="true">
                      ▾
                    </span>
                  </span>
                </button>

                {isOpen && (
                  <div className="order__body">
                    <div className="order__cols">
                      <section>
                        <h3 className="order__h">Items</h3>
                        <ul className="order__items">
                          {o.items.map((i, idx) => (
                            <li key={idx}>
                              <span>
                                {i.qty} × {i.product_id ? <Link to={`/admin/products/${i.product_id}`}>{i.name}</Link> : i.name}
                                {i.color && <span className="muted"> · {i.color}</span>}
                              </span>
                              <span className="mono">{money(i.price * i.qty)}</span>
                            </li>
                          ))}
                          <li className="order__sum">
                            <span>Total · pay in person</span>
                            <span className="mono">{money(o.total)}</span>
                          </li>
                        </ul>
                      </section>
                      <section>
                        <h3 className="order__h">Customer</h3>
                        <p>
                          <strong>{o.customer_name}</strong>
                          <br />
                          {o.city}
                          {o.delivery_method === 'delivery' ? ' · delivery' : ' · pickup'}
                          {o.address && (
                            <>
                              <br />
                              <span className="muted">{o.address}</span>
                            </>
                          )}
                        </p>
                        <div className="order__contact">
                          <a className="btn btn--milk btn--sm" href={`tel:${o.phone.replace(/\s/g, '')}`}>
                            <IconPhone width={16} /> {o.phone}
                          </a>
                          <a className="btn btn--sm" href={waLink(o.phone)} target="_blank" rel="noreferrer">
                            <IconChat width={16} /> WhatsApp
                          </a>
                        </div>
                        {o.note && (
                          <p className="order__note">
                            <span className="hand">their note:</span> {o.note}
                          </p>
                        )}
                        <p className="muted mono" style={{ fontSize: '0.75rem', marginTop: 8 }}>
                          ordered {dateTime(o.created_at)}
                        </p>
                      </section>
                    </div>

                    <label className="field">
                      <span className="field__label">
                        Private note <small>only you see this</small>
                      </span>
                      <textarea
                        className="textarea"
                        style={{ minHeight: 70 }}
                        defaultValue={o.admin_note}
                        placeholder="e.g. paid 20 DT deposit, meeting Saturday at 3pm"
                        onBlur={(e) => e.target.value !== o.admin_note && patch(o, { admin_note: e.target.value }, 'Note saved')}
                      />
                    </label>

                    <div className="order__actions">
                      {next && (
                        <button className="btn btn--ink btn--sm" onClick={() => patch(o, { status: next }, `Moved to “${orderStatusLabel(next)}”`)}>
                          Mark as {orderStatusLabel(next).toLowerCase()} →
                        </button>
                      )}
                      <label className="order__status">
                        <span className="sr-only">Status</span>
                        <select
                          className="select"
                          value={o.status}
                          onChange={(e) => patch(o, { status: e.target.value as OrderStatus }, 'Status updated')}
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <span className="order__spacer" />
                      <ConfirmButton onConfirm={() => remove(o)} />
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
