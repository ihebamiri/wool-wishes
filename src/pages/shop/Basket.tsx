import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Cat, LilyPad } from '../../art/Critters';
import { Empty, ProductVisual, Window } from '../../components/Bits';
import { IconTrash } from '../../components/Icons';
import { useCart } from '../../lib/cart';
import { digitsOnly, money } from '../../lib/format';
import { useDocumentTitle } from '../../lib/hooks';
import { store } from '../../lib/store';
import type { DeliveryMethod } from '../../lib/types';

export default function Basket() {
  useDocumentTitle('Basket');
  const cart = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    customer_name: '',
    phone: '',
    city: '',
    address: '',
    delivery_method: 'pickup' as DeliveryMethod,
    note: '',
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [changes, setChanges] = useState<string[]>([]);

  // stock and prices may have changed since things were added: re-check against the shop
  const refresh = useCallback(async () => {
    try {
      const notes = cart.sync(await store.listProducts());
      if (notes.length) setChanges(notes);
    } catch {
      /* offline: the server still checks everything when the order is placed */
    }
  }, [cart.sync]);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (digitsOnly(form.phone).length < 8) {
      setError('Please check your phone number — we need it to confirm your order.');
      return;
    }
    if (form.delivery_method === 'delivery' && !form.address.trim()) {
      setError('Please add an address (or a meeting point) for the delivery.');
      return;
    }
    setSending(true);
    try {
      const { code } = await store.placeOrder({
        ...form,
        items: cart.lines.map((l) => ({ product_id: l.productId, qty: l.qty, color: l.color })),
      });
      const summary = { code, name: form.customer_name, total: cart.total, method: form.delivery_method };
      cart.clear();
      navigate(`/order/${code}`, { state: summary, replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong, please try again.');
      void refresh(); // e.g. someone else just bought the last one
    } finally {
      setSending(false);
    }
  };

  if (cart.lines.length === 0) {
    return (
      <div className="page basket">
        <Empty title="Your basket is napping" art="cat" action={<Link className="btn btn--ink" to="/shop">Find something cute</Link>}>
          {changes.length > 0
            ? `Sorry — ${changes.join(' · ')}.`
            : 'Nothing in here yet. Wake it up with a cherry charm or a bunny friend!'}
        </Empty>
      </div>
    );
  }

  return (
    <div className="page basket">
      <header className="basket__head">
        <span className="eyebrow">basket.exe</span>
        <h1 className="shop__title">Your basket</h1>
      </header>

      <div className="basket__grid">
        <Window title={`${cart.count} item${cart.count === 1 ? '' : 's'}`} className="basket__items">
          {changes.length > 0 && (
            <div className="alert alert--soft basket__changes" role="status">
              <strong>Your basket was updated:</strong> {changes.join(' · ')}.
            </div>
          )}
          <ul className="lines">
            {cart.lines.map((l) => (
              <li key={l.key} className="line">
                <Link to={`/product/${l.slug}`} className="line__img">
                  <ProductVisual image={l.image} art={l.art} colors={l.colors} alt={l.name} />
                </Link>
                <div className="line__info">
                  <Link to={`/product/${l.slug}`} className="line__name">
                    {l.name}
                  </Link>
                  {l.color && <span className="line__color muted">{l.color}</span>}
                  <span className="line__price mono">{money(l.price)}</span>
                </div>
                <div className="line__qty">
                  <div className="stepper">
                    <button onClick={() => cart.setQty(l.key, l.qty - 1)} disabled={l.qty <= 1} aria-label="One less">
                      −
                    </button>
                    <output>{l.qty}</output>
                    <button onClick={() => cart.setQty(l.key, l.qty + 1)} disabled={cart.room(l.key) <= 0} aria-label="One more">
                      +
                    </button>
                  </div>
                  <button className="icon-btn line__remove" onClick={() => cart.remove(l.key)} aria-label={`Remove ${l.name}`}>
                    <IconTrash />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="basket__total">
            <span>Total</span>
            <strong>{money(cart.total)}</strong>
          </div>
          <p className="basket__paynote hand">paid in person — when it’s in your hands ♡</p>
        </Window>

        <Window title="checkout.exe" tone="pink" className="basket__form">
          <form onSubmit={submit} className="form-grid">
            <label className="field">
              <span className="field__label">Your name</span>
              <input className="input" required maxLength={80} autoComplete="name" value={form.customer_name} onChange={set('customer_name')} />
            </label>
            <label className="field">
              <span className="field__label">
                Phone <small>we’ll call or message to confirm</small>
              </span>
              <input className="input" required type="tel" inputMode="tel" maxLength={30} autoComplete="tel" placeholder="e.g. 20 123 456" value={form.phone} onChange={set('phone')} />
            </label>
            <label className="field">
              <span className="field__label">City</span>
              <input className="input" required maxLength={80} autoComplete="address-level2" value={form.city} onChange={set('city')} />
            </label>

            <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="field__label" style={{ marginBottom: 6 }}>How do you want it?</legend>
              <div className="choice-row">
                <label className="choice">
                  <input type="radio" name="method" value="pickup" checked={form.delivery_method === 'pickup'} onChange={set('delivery_method')} />
                  <span className="choice__dot" />
                  <span>
                    <strong>Pickup</strong>
                    <small>we agree on a place</small>
                  </span>
                </label>
                <label className="choice">
                  <input type="radio" name="method" value="delivery" checked={form.delivery_method === 'delivery'} onChange={set('delivery_method')} />
                  <span className="choice__dot" />
                  <span>
                    <strong>Delivery</strong>
                    <small>fee confirmed by phone</small>
                  </span>
                </label>
              </div>
            </fieldset>

            {form.delivery_method === 'delivery' && (
              <label className="field reveal">
                <span className="field__label">Address</span>
                <textarea className="textarea" style={{ minHeight: 80 }} maxLength={300} autoComplete="street-address" value={form.address} onChange={set('address')} />
              </label>
            )}

            <label className="field">
              <span className="field__label">
                Note <small>optional</small>
              </span>
              <textarea className="textarea" style={{ minHeight: 80 }} maxLength={600} placeholder="A gift? A favourite day for pickup? Tell us!" value={form.note} onChange={set('note')} />
            </label>

            {error && <p className="alert">{error}</p>}

            <button className="btn btn--ink btn--lg btn--block" disabled={sending}>
              {sending ? 'Sending…' : `Place order · ${money(cart.total)}`}
            </button>
            <p className="field__hint" style={{ textAlign: 'center' }}>
              No payment now. You pay in person when you receive your order.
            </p>
          </form>
        </Window>
      </div>
    </div>
  );
}

export function OrderPlaced({ code, name, total }: { code: string; name?: string; total?: number }) {
  useDocumentTitle('Thank you!');
  return (
    <div className="page placed">
      <div className="placed__confetti" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <span key={i} style={{ ['--i' as string]: i }} />
        ))}
      </div>
      <Window title="order_sent.exe" className="placed__window" bodyClass="placed__body">
        <div className="placed__art">
          <Cat className="placed__cat" />
          <LilyPad className="placed__pad" />
        </div>
        <h1>Thank you{name ? `, ${name.split(' ')[0]}` : ''}!</h1>
        <p className="muted">Your order is in the lab. We’ll contact you very soon to confirm everything.</p>
        <div className="placed__code">
          <span className="mono">your order code</span>
          <strong>{code}</strong>
          {total !== undefined && <span className="mono">{money(total)} · pay in person</span>}
        </div>
        <p className="field__hint">Keep this code — you can use it with your phone number to track your order.</p>
        <div className="placed__btns">
          <Link className="btn btn--ink" to={`/track?code=${code}`}>
            Track my order
          </Link>
          <Link className="btn btn--milk" to="/shop">
            Keep browsing
          </Link>
        </div>
      </Window>
    </div>
  );
}
