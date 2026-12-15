import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { CatPeek } from '../art/Critters';
import { Loader } from './Bits';
import { IconCheck, IconClose, IconMinus, IconPlus, IconRotate } from './Icons';

/**
 * How a photo sits in the square frame. Everything is in "frame units" (the square is 1 × 1),
 * so the same framing gives the same picture at any screen size or export size.
 *  - zoom 1 = the photo just covers the square (short side fits). Below 1 the whole photo shows,
 *    with `bg` filling the empty edges.
 *  - x / y = where the photo's centre sits, measured from the square's centre.
 */
export interface Framing {
  zoom: number;
  x: number;
  y: number;
  rot: 0 | 90 | 180 | 270;
  bg: string;
}

export const EDGE_COLORS = [
  { name: 'Milk white', hex: '#ffffff' },
  { name: 'Matcha', hex: '#e6f2de' },
  { name: 'Strawberry milk', hex: '#fbe3ea' },
  { name: 'Butter', hex: '#fcefc7' },
];

export const DEFAULT_FRAMING: Framing = { zoom: 1, x: 0, y: 0, rot: 0, bg: EDGE_COLORS[0].hex };

const MAX_ZOOM = 4;
const FRAME = 0.8; // share of the stage taken by the square; the rest shows what gets cut, faded
const WORK_MAX = 2000; // big phone photos are shrunk to this while framing so dragging stays smooth
const OUT_MAX = 1200;
const OUT_MIN = 600;

interface Pic {
  src: HTMLCanvasElement | ImageBitmap;
  w: number;
  h: number;
  /** pixels of the original per pixel of `src` */
  ratio: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const dims = (pic: Pic, rot: number) => (rot % 180 === 0 ? [pic.w, pic.h] : [pic.h, pic.w]);
const minZoom = (pic: Pic, rot: number) => {
  const [rw, rh] = dims(pic, rot);
  return Math.min(rw, rh) / Math.max(rw, rh);
};

function fit(f: Framing, pic: Pic): Framing {
  const [rw, rh] = dims(pic, f.rot);
  const zoom = clamp(f.zoom, minZoom(pic, f.rot), MAX_ZOOM);
  const s = zoom / Math.min(rw, rh);
  // a side bigger than the square must keep covering it; a smaller side must stay inside it
  const lx = Math.abs(rw * s - 1) / 2;
  const ly = Math.abs(rh * s - 1) / 2;
  return { ...f, zoom, x: clamp(f.x, -lx, lx), y: clamp(f.y, -ly, ly) };
}

/** Zoom to `zoom` while keeping the point `p` (frame units from the centre) still under the finger. */
function zoomAround(f: Framing, zoom: number, p: { x: number; y: number }, pic: Pic): Framing {
  const z = clamp(zoom, minZoom(pic, f.rot), MAX_ZOOM);
  const k = z / f.zoom;
  return fit({ ...f, zoom: z, x: p.x + (f.x - p.x) * k, y: p.y + (f.y - p.y) * k }, pic);
}

/** Draws the photo into the square at (left, top) with side `size`. */
function paint(ctx: CanvasRenderingContext2D, pic: Pic, f: Framing, left: number, top: number, size: number) {
  const [rw, rh] = dims(pic, f.rot);
  const s = (f.zoom / Math.min(rw, rh)) * size;
  ctx.fillStyle = f.bg;
  ctx.fillRect(left, top, size, size);
  ctx.save();
  ctx.translate(left + size / 2 + f.x * size, top + size / 2 + f.y * size);
  ctx.rotate((f.rot * Math.PI) / 180);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(pic.src, (-pic.w * s) / 2, (-pic.h * s) / 2, pic.w * s, pic.h * s);
  ctx.restore();
}

async function loadPic(blob: Blob): Promise<Pic> {
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, WORK_MAX / Math.max(bmp.width, bmp.height));
  if (k === 1) return { src: bmp, w: bmp.width, h: bmp.height, ratio: 1 };
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return { src: c, w: c.width, h: c.height, ratio: 1 / k };
}

/** Renders the framed square as a JPEG file, sized to the detail actually in the frame. */
async function exportPic(pic: Pic, f: Framing): Promise<File> {
  const [rw, rh] = dims(pic, f.rot);
  const size = Math.round(clamp((Math.min(rw, rh) * pic.ratio) / f.zoom, OUT_MIN, OUT_MAX));
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');
  paint(ctx, pic, f, 0, 0, size);
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.95));
  if (!blob) throw new Error('Could not prepare the photo');
  return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
}

export function PhotoFramer({
  source,
  initial,
  step,
  onConfirm,
  onSkip,
  onClose,
}: {
  source: Blob;
  initial?: Framing;
  /** "photo 2 of 3" when several photos were picked at once */
  step?: { index: number; total: number };
  onConfirm: (photo: File, framing: Framing) => void;
  onSkip?: () => void;
  onClose: () => void;
}) {
  const [pic, setPic] = useState<Pic | null>(null);
  const [failed, setFailed] = useState(false);
  const [f, setF] = useState<Framing>(initial ?? DEFAULT_FRAMING);
  const [moving, setMoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stageSize, setStageSize] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ f: Framing; x: number; y: number; dist: number } | null>(null);
  // latest values for the native wheel listener
  const live = useRef({ f, pic });
  live.current = { f, pic };

  // decode the photo (a new one for every source)
  useEffect(() => {
    let alive = true;
    setPic(null);
    setFailed(false);
    loadPic(source)
      .then((p) => {
        if (!alive) return;
        setPic(p);
        setF((cur) => fit(initial ?? { ...DEFAULT_FRAMING, bg: cur.bg }, p));
        requestAnimationFrame(() => stage.current?.focus({ preventScroll: true }));
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
    // `initial` belongs to this source, so only a new source restarts
  }, [source]);

  // keep the canvas matched to the stage size (and pixel density)
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStageSize(el.clientWidth));
    ro.observe(el);
    setStageSize(el.clientWidth);
    return () => ro.disconnect();
  }, [pic]);

  // draw
  useEffect(() => {
    const c = canvas.current;
    if (!c || !pic || !stageSize) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const px = Math.round(stageSize * dpr);
    if (c.width !== px) c.width = c.height = px;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, stageSize, stageSize);
    const F = stageSize * FRAME;
    const m = (stageSize - F) / 2;
    paint(ctx, pic, f, m, m, F);
  }, [pic, f, stageSize]);

  // Esc closes, and the page behind doesn't scroll
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  // mouse wheel / trackpad pinch zooms around the cursor (needs a non-passive listener)
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const { f: cur, pic: p } = live.current;
      if (!p) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const F = r.width * FRAME;
      const at = { x: (e.clientX - r.left - r.width / 2) / F, y: (e.clientY - r.top - r.height / 2) / F };
      setF(zoomAround(cur, cur.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), at, p));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [pic]);

  const restart = () => {
    const pts = [...pointers.current.values()];
    if (!pts.length) {
      gesture.current = null;
      return;
    }
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
    const cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
    const dist = pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0;
    gesture.current = { f: live.current.f, x: cx, y: cy, dist };
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!pic || (e.pointerType === 'mouse' && e.button !== 0)) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId); // keep following the finger outside the box
    } catch {
      /* pointer already gone */
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setMoving(true);
    restart();
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!pic || !pointers.current.has(e.pointerId) || !gesture.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    const r = e.currentTarget.getBoundingClientRect();
    const F = r.width * FRAME;
    const pts = [...pointers.current.values()];
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
    const cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
    let next: Framing = { ...g.f, x: g.f.x + (cx - g.x) / F, y: g.f.y + (cy - g.y) / F };
    if (pts.length > 1 && g.dist > 0) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const at = { x: (cx - r.left - r.width / 2) / F, y: (cy - r.top - r.height / 2) / F };
      next = zoomAround(next, g.f.zoom * (dist / g.dist), at, pic);
    }
    setF(fit(next, pic));
  };

  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (!pointers.current.size) setMoving(false);
    restart();
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!pic) return;
    const d = e.shiftKey ? 0.06 : 0.015;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] };
    if (moves[e.key]) {
      e.preventDefault();
      setF(fit({ ...f, x: f.x + moves[e.key][0], y: f.y + moves[e.key][1] }, pic));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setF(zoomAround(f, f.zoom * 1.1, { x: 0, y: 0 }, pic));
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      setF(zoomAround(f, f.zoom / 1.1, { x: 0, y: 0 }, pic));
    }
  };

  const zoomBy = (k: number) => pic && setF(zoomAround(f, f.zoom * k, { x: 0, y: 0 }, pic));
  const fill = () => pic && setF(fit({ ...f, zoom: 1, x: 0, y: 0 }, pic));
  const whole = () => pic && setF(fit({ ...f, zoom: 0, x: 0, y: 0 }, pic));
  const rotate = () => pic && setF(fit({ ...f, rot: ((f.rot + 90) % 360) as Framing['rot'], zoom: f.zoom < 1 ? 0 : 1, x: 0, y: 0 }, pic));

  const confirm = async () => {
    if (!pic || busy) return;
    setBusy(true);
    try {
      onConfirm(await exportPic(pic, f), f);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const zMin = pic ? minZoom(pic, f.rot) : 1;
  const squareish = zMin > 0.97;
  const showsEdges = f.zoom < 0.999;
  const isFill = Math.abs(f.zoom - 1) < 0.005 && Math.abs(f.x) < 0.002 && Math.abs(f.y) < 0.002;
  const isWhole = !squareish && Math.abs(f.zoom - zMin) < 0.005 && Math.abs(f.x) < 0.002 && Math.abs(f.y) < 0.002;
  // the cat watches the photo move
  const look = { x: clamp(f.x * 4, -1, 1), y: clamp(f.y * 4, -1, 1) };
  const last = !step || step.index === step.total;

  return createPortal(
    <div className="framer" role="dialog" aria-modal="true" aria-labelledby="framer-title">
      <div className="framer__backdrop" onClick={onClose} />
      <div className="framer__wrap">
        <CatPeek className="framer__cat" lookX={look.x} lookY={look.y} />
        <section className="window window--pink framer__window">
          <div className="window__bar">
            <span className="window__title" id="framer-title">
              frame_photo.jpg{step && step.total > 1 ? `  ·  ${step.index} of ${step.total}` : ''}
            </span>
            <button type="button" className="framer__x" onClick={onClose} aria-label="Close without adding">
              <IconClose width={16} />
            </button>
          </div>

          <div className="framer__body">
            <p className="framer__hint">
              <b>Drag</b> to move it · <b>pinch</b> or <b>scroll</b> to zoom
            </p>

            {failed ? (
              <p className="alert">This photo couldn't be opened. Try another one (JPG, PNG or WebP).</p>
            ) : !pic ? (
              <div className="framer__stage framer__stage--loading">
                <Loader text="opening the photo…" />
              </div>
            ) : (
              <div
                ref={stage}
                className={`framer__stage ${moving ? 'is-moving' : ''}`}
                tabIndex={0}
                aria-label="Photo framing area. Use the arrow keys to move the photo, plus and minus to zoom."
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onKeyDown={onKey}
                onDoubleClick={fill}
              >
                <canvas ref={canvas} className="framer__canvas" />
                <div className="framer__frame" aria-hidden="true">
                  <span className="framer__corner framer__corner--tl" />
                  <span className="framer__corner framer__corner--tr" />
                  <span className="framer__corner framer__corner--bl" />
                  <span className="framer__corner framer__corner--br" />
                </div>
              </div>
            )}

            {pic && !failed && (
              <div className="framer__controls">
                <div className="framer__zoom">
                  <button type="button" className="framer__round" onClick={() => zoomBy(1 / 1.15)} disabled={f.zoom <= zMin + 0.001} aria-label="Zoom out">
                    <IconMinus width={18} />
                  </button>
                  <input
                    type="range"
                    className="framer__range"
                    min={zMin}
                    max={MAX_ZOOM}
                    step={0.01}
                    value={f.zoom}
                    onChange={(e) => setF(zoomAround(f, e.target.valueAsNumber, { x: 0, y: 0 }, pic))}
                    aria-label="Zoom"
                    style={{ ['--p' as string]: `${((f.zoom - zMin) / (MAX_ZOOM - zMin)) * 100}%` }}
                  />
                  <button type="button" className="framer__round" onClick={() => zoomBy(1.15)} disabled={f.zoom >= MAX_ZOOM - 0.001} aria-label="Zoom in">
                    <IconPlus width={18} />
                  </button>
                </div>

                <div className="framer__chips">
                  <button type="button" className="framer__chip" aria-pressed={isFill} onClick={fill}>
                    <span className="framer__chip-ico framer__chip-ico--fill" aria-hidden="true" />
                    Fill the square
                  </button>
                  {!squareish && (
                    <button type="button" className="framer__chip" aria-pressed={isWhole} onClick={whole}>
                      <span className={`framer__chip-ico framer__chip-ico--whole ${dims(pic, f.rot)[0] > dims(pic, f.rot)[1] ? 'is-wide' : ''}`} aria-hidden="true" />
                      Whole photo
                    </button>
                  )}
                  <button type="button" className="framer__chip" onClick={rotate}>
                    <IconRotate width={16} />
                    Rotate
                  </button>
                </div>

                {showsEdges && (
                  <div className="framer__edges">
                    <span className="field__label">
                      Edges <small>colour around the photo</small>
                    </span>
                    <div className="swatches">
                      {EDGE_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          className="swatch swatch--plain"
                          style={{ ['--c' as string]: c.hex }}
                          aria-pressed={f.bg === c.hex}
                          aria-label={c.name}
                          title={c.name}
                          onClick={() => setF({ ...f, bg: c.hex })}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="framer__foot">
              {onSkip && step && step.total > 1 ? (
                <button type="button" className="btn btn--ghost btn--sm" onClick={onSkip}>
                  Skip this one
                </button>
              ) : (
                <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
                  Cancel
                </button>
              )}
              <button type="button" className="btn btn--ink" onClick={() => void confirm()} disabled={!pic || busy || failed}>
                <IconCheck width={18} />
                {busy ? 'Preparing…' : last ? 'Use this photo' : 'Next photo'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>,
    document.body,
  );
}

/** Fetches an already-uploaded photo so it can be framed again. */
export async function photoBlob(url: string): Promise<Blob> {
  const res = await fetch(url, { mode: 'cors', cache: 'no-store' });
  if (!res.ok) throw new Error('Could not open this photo');
  return res.blob();
}
