import { useState, type FormEvent } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Frog, YarnBall } from '../../art/Critters';
import { Window } from '../../components/Bits';
import { IconSearch } from '../../components/Icons';
import { money, shortDate } from '../../lib/format';
import { useDocumentTitle } from '../../lib/hooks';
import { ORDER_STATUSES } from '../../lib/shop';
import { store } from '../../lib/store';
import type { TrackedOrder } from '../../lib/types';
import { OrderPlaced } from './Basket';

const FLOW = ORDER_STATUSES.filter((s) => s.id !== 'cancelled');

export default function Track() {
  useDocumentTitle('Track order');
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get('code') ?? '');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'missing'>('idle');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState('loading');
    try {
      const o = await store.trackOrder(code, phone);
      setOrder(o);
      setState(o ? 'idle' : 'missing');
    } catch {
      setState('missing');
    }
  };

  const stepIndex = order ? FLOW.findIndex((s) => s.id === order.status) : -1;

  return (
    <div className="page track">
      <header className="track__head">
        <span className="eyebrow">where is my wish?</span>
        <h1 className="shop__title">Track your order</h1>
        <p className="muted">Enter the code you got after ordering and the phone number you used.</p>
      </header>

      <Window title="tracker.exe" tone="butter" className="track__window">
        <form className="track__form" onSubmit={submit}>
          <label className="field">
            <span className="field__label">Order code</span>
            <input className="input mono" required placeholder="WW-XXXXX" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          </label>
          <label className="field">
            <span className="field__label">Phone</span>
            <input className="input" required type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          <button className="btn btn--ink" disabled={state === 'loading'}>
            <IconSearch width={20} /> {state === 'loading' ? 'Looking…' : 'Find it'}
          </button>
        </form>

        {state === 'missing' && (
          <div className="track__missing">
            <Frog className="track__frog" />
            <p>
              <strong>Hmm, the frog can’t find that order.</strong>
              <br />
              Check the code and phone number, or message us on Instagram.
            </p>
          </div>
        )}

        {order && state === 'idle' && (
          <div className="track__result reveal">
            <div className="track__summary">
              <span className="mono">{order.code}</span>
              <span className="muted">
                ordered {shortDate(order.created_at)} · {order.delivery_method} · {money(order.total)}
              </span>
            </div>
            {order.status === 'cancelled' ? (
              <p className="alert">This order was cancelled. Message us if you have any question!</p>
            ) : (
              <ol className="yarn-track" style={{ ['--progress' as string]: stepIndex / (FLOW.length - 1) }}>
                {FLOW.map((s, i) => (
                  <li key={s.id} className={i < stepIndex ? 'is-done' : i === stepIndex ? 'is-current' : ''}>
                    <span className="yarn-track__dot">{i === stepIndex ? <YarnBall color="#f7c9d3" /> : null}</span>
                    <strong>{s.label}</strong>
                    <small>{s.hint}</small>
                  </li>
                ))}
              </ol>
            )}
            <ul className="track__items">
              {order.items.map((it, i) => (
                <li key={i}>
                  {it.qty} × {it.name}
                  {it.color ? <span className="muted"> · {it.color}</span> : null}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Window>
    </div>
  );
}

export function OrderPlacedPage() {
  const { code = '' } = useParams();
  const location = useLocation();
  const s = (location.state ?? {}) as { name?: string; total?: number };
  return <OrderPlaced code={code} name={s.name} total={s.total} />;
}
