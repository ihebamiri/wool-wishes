import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductArt } from '../../art/ProductArt';
import { Loader, Window } from '../../components/Bits';
import { IconClose, IconCrop, IconLeft, IconUpload } from '../../components/Icons';
import { PhotoFramer, photoBlob, type Framing } from '../../components/PhotoFramer';
import { ProductCard } from '../../components/ProductCard';
import { slugify } from '../../lib/format';
import { CATEGORIES, YARN_COLORS } from '../../lib/shop';
import { store } from '../../lib/store';
import { useToast } from '../../lib/toast';
import type { ArtKey, Product, ProductInput } from '../../lib/types';
import { AdminHead, ConfirmButton } from './AdminLayout';
import { toInput } from './Products';

const ARTS: ArtKey[] = ['bag', 'granny-bag', 'cherry', 'bunny', 'daisy', 'bow', 'moon-star', 'sunflower', 'top', 'heart-blanket', 'bookmark', 'yarn'];

/** Photos waiting to be framed: new ones picked from the device, or one already added being re-framed. */
type FrameJob =
  | { kind: 'new'; files: File[]; at: number }
  | { kind: 'again'; url: string; source: Blob; initial?: Framing };

const EMPTY: ProductInput = {
  name: '',
  slug: '',
  description: '',
  price: 0,
  category: 'bags',
  colors: [],
  images: [],
  art: 'yarn',
  stock: 1,
  made_to_order: false,
  featured: false,
  visible: true,
};

export default function ProductEditor() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const toast = useToast();
  const [p, setP] = useState<ProductInput | null>(isNew ? EMPTY : null);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<string>(new Date().toISOString());
  const [job, setJob] = useState<FrameJob | null>(null);
  const [replacing, setReplacing] = useState<string[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  // the untouched photo behind each framed upload, so re-framing in this visit starts from the full picture
  const originals = useRef(new Map<string, { source: Blob; framing: Framing }>());
  // photos saved with the product, and photos uploaded during this visit: whatever ends up unused gets deleted
  const savedImages = useRef<string[]>([]);
  const newUploads = useRef(new Set<string>());
  // uploads run one after another, so photos keep the order they were framed in
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (isNew) return;
    store.listProducts({ includeHidden: true }).then((all) => {
      const found = all.find((x) => x.id === id);
      if (found) {
        setP(toInput(found));
        setCreated(found.created_at);
        savedImages.current = found.images;
      } else setError('Product not found');
    });
  }, [id, isNew]);

  // leaving without saving: photos uploaded for nothing are removed again
  useEffect(() => {
    const uploads = newUploads.current;
    return () => {
      if (uploads.size) void store.removeImages([...uploads]).catch(() => {});
      uploads.clear();
    };
  }, []);

  const closeFramer = useCallback(() => setJob(null), []);

  if (error && !p) return <p className="alert">{error}</p>;
  if (!p) return <Loader />;

  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setP((cur) => (cur ? { ...cur, [k]: v } : cur));

  const onName = (name: string) => {
    setP((cur) => (cur ? { ...cur, name, slug: slugTouched ? cur.slug : slugify(name) } : cur));
  };

  const toggleColor = (c: string) => set('colors', p.colors.includes(c) ? p.colors.filter((x) => x !== c) : [...p.colors, c]);

  const pick = (files: FileList | null) => {
    if (!files?.length) return;
    setJob({ kind: 'new', files: Array.from(files).slice(0, 8), at: 0 });
  };

  /** Uploads a framed photo in the background (one at a time) and hands back its address. */
  const send = (photo: File, original: Blob, framing: Framing, done: (url: string) => void, always: () => void) => {
    queue.current = queue.current.then(async () => {
      try {
        const url = await store.uploadImage(photo, 'products');
        newUploads.current.add(url);
        originals.current.set(url, { source: original, framing });
        done(url);
      } catch (e) {
        toast(e instanceof Error ? e.message : 'Upload failed', 'bad');
      } finally {
        always();
      }
    });
  };

  const framed = (photo: File, framing: Framing) => {
    if (!job) return;
    if (job.kind === 'new') {
      setUploading((n) => n + 1);
      send(
        photo,
        job.files[job.at],
        framing,
        (url) => setP((cur) => (cur ? { ...cur, images: [...cur.images, url] } : cur)),
        () => setUploading((n) => n - 1),
      );
      nextPhoto();
    } else {
      const old = job.url;
      setReplacing((r) => [...r, old]);
      send(
        photo,
        job.source,
        framing,
        (url) => setP((cur) => (cur ? { ...cur, images: cur.images.map((x) => (x === old ? url : x)) } : cur)),
        () => setReplacing((r) => r.filter((x) => x !== old)),
      );
      setJob(null);
    }
  };

  const nextPhoto = () =>
    setJob((j) => (j?.kind === 'new' && j.at + 1 < j.files.length ? { ...j, at: j.at + 1 } : null));

  const frameAgain = async (url: string) => {
    const known = originals.current.get(url);
    if (known) {
      setJob({ kind: 'again', url, source: known.source, initial: known.framing });
      return;
    }
    try {
      setJob({ kind: 'again', url, source: await photoBlob(url) });
    } catch {
      toast("Couldn't open this photo to frame it. You can remove it and add it again.", 'bad');
    }
  };

  const moveImage = (i: number, dir: -1 | 1) => {
    const imgs = [...p.images];
    const j = i + dir;
    if (j < 0 || j >= imgs.length) return;
    [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
    set('images', imgs);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!p.slug) {
      setError('Please give the product a name.');
      return;
    }
    setSaving(true);
    try {
      const saved = await store.saveProduct({ ...p, id: isNew ? undefined : id });
      // photos that were replaced or removed are no longer used anywhere: free the space
      const kept = new Set(p.images);
      const unused = [...new Set([...savedImages.current, ...newUploads.current])].filter((u) => !kept.has(u));
      if (unused.length) void store.removeImages(unused).catch(() => {});
      savedImages.current = p.images;
      newUploads.current.clear();
      toast(isNew ? 'New creation added ✿' : 'Saved!');
      navigate(isNew ? `/admin/products/${saved.id}` : '/admin/products', { replace: isNew });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!id) return;
    await store.deleteProduct(id);
    toast('Product deleted');
    navigate('/admin/products');
  };

  const preview: Product = { ...p, id: id ?? 'preview', slug: p.slug || 'new-product', name: p.name || 'New product', created_at: created };

  return (
    <>
      <Link to="/admin/products" className="backlink">
        <IconLeft width={18} /> all products
      </Link>
      <AdminHead title={isNew ? 'New product' : p.name || 'Edit product'}>
        {!isNew && p.visible && (
          <Link className="btn btn--milk btn--sm" to={`/product/${p.slug}`} target="_blank">
            View in shop
          </Link>
        )}
      </AdminHead>

      <form className="editor" onSubmit={save}>
        <div className="editor__main">
          <Window title="details.txt">
            <div className="form-grid form-grid--2">
              <label className="field span-2">
                <span className="field__label">Name</span>
                <input className="input" required maxLength={120} value={p.name} onChange={(e) => onName(e.target.value)} placeholder="e.g. Strawberry Bag Charm" />
              </label>
              <label className="field">
                <span className="field__label">
                  Price <small>DT</small>
                </span>
                <input
                  className="input"
                  type="number"
                  min={0}
                  step="0.5"
                  inputMode="decimal"
                  required
                  value={Number.isNaN(p.price) ? '' : p.price}
                  onChange={(e) => set('price', e.target.valueAsNumber)}
                />
              </label>
              <label className="field">
                <span className="field__label">Category</span>
                <select className="select" value={p.category} onChange={(e) => set('category', e.target.value as ProductInput['category'])}>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field span-2">
                <span className="field__label">Description</span>
                <textarea className="textarea" maxLength={1500} value={p.description} onChange={(e) => set('description', e.target.value)} placeholder="Size, materials, what makes it special…" />
              </label>
              <label className="field span-2">
                <span className="field__label">
                  Link name <small>/product/{p.slug || '…'}</small>
                </span>
                <input
                  className="input mono"
                  value={p.slug}
                  maxLength={80}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set('slug', slugify(e.target.value));
                  }}
                />
              </label>
            </div>
          </Window>

          <Window title="photos/" tone="pink">
            <p className="field__hint" style={{ marginBottom: 12 }}>
              The first photo is the cover. Photos show as squares in the shop, so you frame each one as you add it. The{' '}
              <IconCrop width={14} style={{ display: 'inline-block', verticalAlign: '-2px' }} /> button on a photo frames it again.
            </p>
            <div className="photos">
              {p.images.map((src, i) => (
                <div key={src.slice(-40) + i} className="photo">
                  <img src={src} alt={`Photo ${i + 1}`} />
                  {i === 0 && <span className="badge badge--butter photo__cover">cover</span>}
                  <button type="button" className="photo__frame" onClick={() => void frameAgain(src)} disabled={replacing.includes(src)} aria-label="Frame this photo again" title="Frame again">
                    <IconCrop width={15} />
                  </button>
                  {replacing.includes(src) && (
                    <div className="photo__busy">
                      <Loader text="" />
                    </div>
                  )}
                  <div className="photo__tools">
                    <button type="button" onClick={() => moveImage(i, -1)} disabled={i === 0} aria-label="Move left">
                      ←
                    </button>
                    <button type="button" onClick={() => moveImage(i, 1)} disabled={i === p.images.length - 1} aria-label="Move right">
                      →
                    </button>
                    <button type="button" onClick={() => set('images', p.images.filter((_, j) => j !== i))} aria-label="Remove photo">
                      <IconClose width={14} />
                    </button>
                  </div>
                </div>
              ))}
              {Array.from({ length: uploading }, (_, i) => (
                <div key={`up${i}`} className="photo photo--loading">
                  <Loader text="" />
                </div>
              ))}
              <button type="button" className="photo photo--add" onClick={() => fileInput.current?.click()}>
                <IconUpload />
                <span>Add photos</span>
              </button>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                pick(e.target.files);
                e.target.value = '';
              }}
            />
            {job && (
              <PhotoFramer
                key={job.kind === 'new' ? 'new' : `again-${job.url}`}
                source={job.kind === 'new' ? job.files[job.at] : job.source}
                initial={job.kind === 'again' ? job.initial : undefined}
                step={job.kind === 'new' ? { index: job.at + 1, total: job.files.length } : undefined}
                onConfirm={framed}
                onSkip={nextPhoto}
                onClose={closeFramer}
              />
            )}

            {p.images.length === 0 && (
              <div className="field" style={{ marginTop: 18 }}>
                <span className="field__label">
                  No photo yet? <small>pick a drawing to show instead</small>
                </span>
                <div className="art-picker">
                  {ARTS.map((a) => (
                    <button type="button" key={a} className="art-pick" aria-pressed={p.art === a} onClick={() => set('art', a)} title={a}>
                      <ProductArt art={a} colors={p.colors} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Window>

          <Window title="colours & stock" tone="butter">
            <div className="form-grid">
              <div className="field">
                <span className="field__label">
                  Colours available <small>{p.colors.length ? p.colors.join(', ') : 'none'}</small>
                </span>
                <div className="swatches">
                  {YARN_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c.name}
                      className="swatch"
                      style={{ ['--c' as string]: c.hex }}
                      aria-pressed={p.colors.includes(c.name)}
                      aria-label={c.name}
                      title={c.name}
                      onClick={() => toggleColor(c.name)}
                    />
                  ))}
                </div>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={p.made_to_order}
                  onChange={(e) => setP((cur) => (cur ? { ...cur, made_to_order: e.target.checked, stock: e.target.checked ? null : 1 } : cur))}
                />
                Made to order (no stock limit)
              </label>
              {!p.made_to_order && (
                <label className="field" style={{ maxWidth: 220 }}>
                  <span className="field__label">
                    How many ready? <small>0 = sold out</small>
                  </span>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={p.stock ?? 0}
                    onChange={(e) => set('stock', Math.max(0, Math.floor(e.target.valueAsNumber || 0)))}
                  />
                </label>
              )}
            </div>
          </Window>
        </div>

        <aside className="editor__side">
          <div className="editor__sticky">
            <p className="eyebrow">live preview</p>
            <div className="editor__preview">
              <ProductCard product={preview} />
            </div>
            <div className="editor__toggles">
              <label className="switch">
                <input type="checkbox" checked={p.visible} onChange={(e) => set('visible', e.target.checked)} />
                Visible in the shop
              </label>
              <label className="switch">
                <input type="checkbox" checked={p.featured} onChange={(e) => set('featured', e.target.checked)} />
                Feature on home page
              </label>
            </div>
            {error && <p className="alert">{error}</p>}
            <button className="btn btn--ink btn--block" disabled={saving || uploading > 0 || replacing.length > 0}>
              {saving ? 'Saving…' : uploading > 0 || replacing.length > 0 ? 'Uploading photos…' : isNew ? 'Add product' : 'Save changes'}
            </button>
            {!isNew && (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <ConfirmButton onConfirm={remove} label="Delete">
                  Delete this product
                </ConfirmButton>
              </div>
            )}
          </div>
        </aside>
      </form>
    </>
  );
}
