import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CatPeek, Heart, Paw, Sparkle, YarnBall } from '../art/Critters';
import { ProductArt } from '../art/ProductArt';
import { IconArrow } from './Icons';
import type { ArtKey } from '../lib/types';

/** Retro OS-style window frame. */
export function Window({
  title,
  tone,
  children,
  className = '',
  bodyClass = '',
  icon,
}: {
  title: ReactNode;
  tone?: 'pink' | 'butter' | 'sky' | 'milk';
  children: ReactNode;
  className?: string;
  bodyClass?: string;
  icon?: ReactNode;
}) {
  return (
    <section className={`window ${tone ? `window--${tone}` : ''} ${className}`}>
      <div className="window__bar">
        <span className="window__title">
          {icon}
          {title}
        </span>
        <span className="window__dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      </div>
      <div className={`window__body ${bodyClass}`}>{children}</div>
    </section>
  );
}

export function SplitLink({ to, children, ink, href }: { to?: string; href?: string; children: ReactNode; ink?: boolean }) {
  const inner = (
    <>
      <span className="split__icon">
        <IconArrow />
      </span>
      <span className="split__label">{children}</span>
    </>
  );
  const cls = `split ${ink ? 'split--ink' : ''}`;
  if (href)
    return (
      <a className={cls} href={href} target="_blank" rel="noreferrer">
        {inner}
      </a>
    );
  return (
    <Link className={cls} to={to ?? '/'}>
      {inner}
    </Link>
  );
}

export function Marquee({ items }: { items: string[] }) {
  const icons = [<Paw key="p" />, <Heart key="h" style={{ color: '#f7c9d3' }} />, <Sparkle key="s" />];
  const row = (
    <span className="marquee__item">
      {items.map((t, i) => (
        <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 18 }}>
          {t}
          {icons[i % icons.length]}
        </span>
      ))}
    </span>
  );
  return (
    <div className="marquee-clip" aria-hidden="true">
      <div className="marquee">
        <div className="marquee__track">
          {row}
          {row}
          {row}
          {row}
        </div>
      </div>
    </div>
  );
}

export function Loader({ text = 'winding the yarn…' }: { text?: string }) {
  return (
    <div className="loader" role="status">
      <YarnBall />
      <span>{text}</span>
    </div>
  );
}

export function Empty({
  title,
  children,
  art = 'cat',
  action,
}: {
  title: string;
  children?: ReactNode;
  art?: 'cat' | ArtKey;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      {art === 'cat' ? <CatPeek className="empty__art" /> : <ProductArt art={art} className="empty__art" />}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/** Product photo, or the hand-drawn illustration if there's no photo yet. */
export function ProductVisual({
  image,
  art,
  colors,
  alt,
  className = '',
  eager,
}: {
  image: string | null | undefined;
  art: ArtKey | null;
  colors: string[];
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  return (
    <div className={`pvisual ${image ? 'pvisual--photo' : 'pvisual--art'} ${className}`}>
      {image ? (
        <img src={image} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
      ) : (
        <ProductArt art={art} colors={colors} />
      )}
    </div>
  );
}

export function ArrowDoodle({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 80 60" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={flip ? { transform: 'scaleX(-1)' } : undefined} aria-hidden="true">
      <path d="M6 8 C 20 40, 44 50, 70 44" />
      <path d="M58 34 L 71 44 L 57 52" />
    </svg>
  );
}
