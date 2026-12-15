import { Link } from 'react-router-dom';
import { CatPeek } from '../art/Critters';
import { useCart } from '../lib/cart';
import { money } from '../lib/format';
import { colorHex } from '../lib/shop';
import { useToast } from '../lib/toast';
import type { Product } from '../lib/types';
import { ProductVisual } from './Bits';
import { IconPlus } from './Icons';

export function stockBadge(p: Product) {
  if (p.made_to_order) return <span className="badge badge--sky">made to order</span>;
  if (p.stock === 0) return <span className="badge badge--milk">sold out</span>;
  if (p.stock === 1) return <span className="badge badge--pink">last one!</span>;
  if (p.stock !== null && p.stock <= 3) return <span className="badge badge--butter">only {p.stock} left</span>;
  return null;
}

export const isSoldOut = (p: Product) => !p.made_to_order && p.stock === 0;

const CAT_FURS = ['#fffaf0', '#f4e3cf', '#e8e8e8', '#fbe3c6'];

export function ProductCard({ product: p, index = 0 }: { product: Product; index?: number }) {
  const cart = useCart();
  const toast = useToast();
  const soldOut = isSoldOut(p);

  const quickAdd = () => {
    if (cart.add(p, p.colors[0] ?? null, 1)) toast(`${p.name} hopped into your basket`);
    else toast(`All the ${p.name} we have are already in your basket`);
  };

  return (
    <div className="pcard-wrap reveal" style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}>
      <CatPeek className="pcard__peek" fur={CAT_FURS[index % CAT_FURS.length]} />
      <article className={`pcard ${soldOut ? 'is-soldout' : ''}`} data-cat={p.category}>
        <Link to={`/product/${p.slug}`} className="pcard__link">
          <div className="pcard__bar">
            <span className="pcard__file">{p.slug}.{p.images.length ? 'jpg' : 'png'}</span>
            <span className="window__dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </div>
          <ProductVisual className="pcard__visual" image={p.images[0]} art={p.art} colors={p.colors} alt={p.name} />
          <div className="pcard__info">
            <h3 className="pcard__name">{p.name}</h3>
            <div className="pcard__meta">
              <span className="pcard__price">{money(p.price)}</span>
              {p.colors.length > 0 && (
                <span className="pcard__colors" aria-label={`Colors: ${p.colors.join(', ')}`}>
                  {[...new Set(p.colors)].slice(0, 4).map((c) => (
                    <span key={c} className="swatch swatch--sm" style={{ ['--c' as string]: colorHex(c) }} />
                  ))}
                </span>
              )}
            </div>
          </div>
        </Link>
        <div className="pcard__badges">{stockBadge(p)}</div>
        {!soldOut && (
          <button className="pcard__add" onClick={quickAdd} aria-label={`Add ${p.name} to basket`}>
            <IconPlus />
          </button>
        )}
      </article>
    </div>
  );
}
