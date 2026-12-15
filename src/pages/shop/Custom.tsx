import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Cat, Frog, Sparkle } from '../../art/Critters';
import { ArrowDoodle, Window } from '../../components/Bits';
import { IconClose, IconImage } from '../../components/Icons';
import { digitsOnly } from '../../lib/format';
import { useDocumentTitle } from '../../lib/hooks';
import { BUDGETS, CUSTOM_KINDS, YARN_COLORS } from '../../lib/shop';
import { store } from '../../lib/store';

export default function Custom() {
  useDocumentTitle('Custom order');
  const [params] = useSearchParams();
  const ref = params.get('ref');
  const [form, setForm] = useState({
    name: '',
    phone: '',
    instagram: '',
    kind: CUSTOM_KINDS[0],
    idea: ref ? `Something like the “${ref}”, but…` : '',
    budget: BUDGETS[1],
    deadline: '',
  });
  const [colors, setColors] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleColor = (c: string) => setColors((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : cs.length >= 5 ? cs : [...cs, c]));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (digitsOnly(form.phone).length < 8) {
      setError('Please check your phone number so we can reach you.');
      return;
    }
    setSending(true);
    try {
      const image_url = file ? await store.uploadImage(file, 'inspiration') : null;
      await store.submitCustomRequest({ ...form, colors, image_url });
      setDone(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong, please try again.');
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div className="page custom">
        <Window title="wish_sent.exe" tone="pink" className="placed__window" bodyClass="placed__body">
          <div className="placed__art">
            <Frog className="placed__cat" accessory="hat" />
          </div>
          <h1>Your wish is on its way!</h1>
          <p className="muted">
            We’ll look at your idea and message you to talk about details, timing and price. Thank you for dreaming with us ♡
          </p>
          <div className="placed__btns">
            <Link className="btn btn--ink" to="/shop">
              Browse the shop
            </Link>
          </div>
        </Window>
      </div>
    );
  }

  return (
    <div className="page custom">
      <header className="custom__head">
        <div>
          <span className="eyebrow">custom_order.exe</span>
          <h1 className="shop__title">
            Make a <em>wish</em>
          </h1>
          <p className="muted custom__lead">
            Dreaming of a bag in your favourite colours, a plushie of your cat, or a matching set for your bestie? Tell
            us about it — every custom piece is made just for you.
          </p>
        </div>
        <div className="custom__art" aria-hidden="true">
          <Cat className="custom__cat" fur="#e8e8e8" />
          <Sparkle className="custom__spark" />
          <p className="note custom__note">
            anything you
            <br />
            can imagine!
            <ArrowDoodle flip />
          </p>
        </div>
      </header>

      <Window title="your_wish.txt" className="custom__window">
        <form className="form-grid form-grid--2" onSubmit={submit}>
          <label className="field">
            <span className="field__label">Your name</span>
            <input className="input" required maxLength={80} autoComplete="name" value={form.name} onChange={set('name')} />
          </label>
          <label className="field">
            <span className="field__label">Phone</span>
            <input className="input" required type="tel" inputMode="tel" maxLength={30} autoComplete="tel" value={form.phone} onChange={set('phone')} />
          </label>
          <label className="field">
            <span className="field__label">
              Instagram <small>optional</small>
            </span>
            <input className="input" maxLength={60} placeholder="@you" value={form.instagram} onChange={set('instagram')} />
          </label>
          <label className="field">
            <span className="field__label">What would you like?</span>
            <select className="select" value={form.kind} onChange={set('kind')}>
              {CUSTOM_KINDS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>

          <label className="field span-2">
            <span className="field__label">Describe your wish</span>
            <textarea
              className="textarea"
              required
              minLength={3}
              maxLength={2000}
              placeholder="Size, shape, details, who it's for… the more the better!"
              value={form.idea}
              onChange={set('idea')}
            />
          </label>

          <div className="field span-2">
            <span className="field__label">
              Colours <small>pick up to 5 · {colors.length ? colors.join(', ') : 'none yet'}</small>
            </span>
            <div className="swatches">
              {YARN_COLORS.map((c) => (
                <button
                  type="button"
                  key={c.name}
                  className="swatch"
                  style={{ ['--c' as string]: c.hex }}
                  aria-pressed={colors.includes(c.name)}
                  aria-label={c.name}
                  title={c.name}
                  onClick={() => toggleColor(c.name)}
                />
              ))}
            </div>
          </div>

          <label className="field">
            <span className="field__label">Budget</span>
            <select className="select" value={form.budget} onChange={set('budget')}>
              {BUDGETS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">
              When do you need it? <small>optional</small>
            </span>
            <input className="input" maxLength={120} placeholder="e.g. for a birthday on 20 March" value={form.deadline} onChange={set('deadline')} />
          </label>

          <div className="field span-2">
            <span className="field__label">
              Inspiration photo <small>optional</small>
            </span>
            {preview ? (
              <div className="upload-preview">
                <img src={preview} alt="Your inspiration" />
                <button type="button" className="icon-btn" onClick={() => setFile(null)} aria-label="Remove photo">
                  <IconClose />
                </button>
              </div>
            ) : (
              <button type="button" className="dropzone" onClick={() => fileInput.current?.click()}>
                <IconImage />
                <span>
                  <strong>Add a picture</strong>
                  <small>a screenshot, a sketch, a Pinterest find…</small>
                </span>
              </button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setFile(f);
                e.target.value = '';
              }}
            />
          </div>

          {error && <p className="alert span-2">{error}</p>}

          <div className="span-2 custom__submit">
            <button className="btn btn--ink btn--lg" disabled={sending}>
              {sending ? 'Sending your wish…' : 'Send my wish'}
            </button>
            <span className="field__hint">No commitment — we’ll talk about it first.</span>
          </div>
        </form>
      </Window>
    </div>
  );
}
