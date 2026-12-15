import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Paw } from '../../art/Critters';
import { Empty, Loader, ProductVisual } from '../../components/Bits';
import { IconBasket, IconLeft } from '../../components/Icons';
import { ProductCard, isSoldOut, stockBadge } from '../../components/ProductCard';
import { useCart } from '../../lib/cart';
import { money } from '../../lib/format';
import { useDocumentTitle, useLoad } from '../../lib/hooks';
import { categoryLabel, colorHex } from '../../lib/shop';
import { store } from '../../lib/store';
import { useToast } from '../../lib/toast';

export default function ProductPage() {
  const { slug = '' } = useParams();
  const { data, loading } = useLoad(async () => {
    const [product, all] = await Promise.all([store.getProduct(slug), store.listProducts()]);
    return { product, all };
  }, [slug]);
  const product = data?.product ?? null;
  useDocumentTitle(product?.name ?? '');

  const cart = useCart();
  const toast = useToast();
  const [img, setImg] = useState(0);
  const [color, setColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const colors = useMemo(() => [...new Set(product?.colors ?? [])], [product]);
  useEffect(() => {
    setImg(0);
    setQty(1);
    setColor(colors[0] ?? null);
  }, [product?.id, colors]);

  const related = useMemo(() => {
    if (!data?.product) return [];
    const others = data.all.filter((p) => p.id !== data.product!.id);
    const same = others.filter((p) => p.category === data.product!.category);
    return [...same, ...others.filter((p) => p.category !== data.product!.category)].slice(0, 4);
  }, [data]);

  if (loading) return <Loader />;
  if (!product || !product.visible)
    return (
      <div className="page">
        <Empty title="This piece wandered off" action={<Link className="btn" to="/shop">Back to the shop</Link>}>
          Maybe it found a new home already. There’s plenty more in the shop!
        </Empty>
      </div>
    );

  const soldOut = isSoldOut(product);
  const max = product.made_to_order || product.stock === null ? 20 : product.stock;
  const images = product.images;

  const add = () => {
    const added = cart.add(product, color, qty);
    if (!added) {
      toast(`All the ${product.name} we have are already in your basket`);
      return;
    }
    toast(
      added < qty
        ? `Only ${added} more available — ${added} × ${product.name} added`
        : `${added} × ${product.name} hopped into your basket`,
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <div className="page product">
      <Link to="/shop" className="backlink">
        <IconLeft width={18} /> back to the shop
      </Link>

      <div className="product__grid">
        <div className="product__gallery">
          <div className="product__frame window" data-cat={product.category}>
            <div className="window__bar">
              <span className="window__title">
                {product.slug}.{images.length ? 'jpg' : 'png'}
              </span>
              <span className="window__dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </div>
            <ProductVisual
              key={img}
              className="product__main"
              image={images[img]}
              art={product.art}
              colors={product.colors}
              alt={product.name}
              eager
            />
            <div className="product__stock">{stockBadge(product)}</div>
          </div>
          {images.length > 1 && (
            <div className="product__thumbs" role="tablist" aria-label="Photos">
              {images.map((src, i) => (
                <button key={src + i} role="tab" aria-selected={i === img} className="product__thumb" onClick={() => setImg(i)}>
                  <img src={src} alt={`${product.name} photo ${i + 1}`} loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="product__info">
          <span className="eyebrow">{categoryLabel(product.category).toLowerCase()}</span>
          <h1 className="product__name">{product.name}</h1>
          <p className="product__price">{money(product.price)}</p>
          {product.description && <p className="product__desc">{product.description}</p>}

          {colors.length > 0 && (
            <div className="product__opt">
              <span className="field__label">
                Colour <small>{color}</small>
              </span>
              <div className="swatches">
                {colors.map((c) => (
                  <button
                    key={c}
                    className="swatch"
                    style={{ ['--c' as string]: colorHex(c) }}
                    aria-pressed={color === c}
                    aria-label={c}
                    title={c}
                    onClick={() => setColor(c)}
                  />
                ))}
              </div>
            </div>
          )}

          {!soldOut && (
            <div className="product__buy">
              <div className="stepper" aria-label="Quantity">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="One less">
                  −
                </button>
                <output aria-live="polite">{qty}</output>
                <button onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max} aria-label="One more">
                  +
                </button>
              </div>
              <button className={`btn btn--ink btn--lg product__add ${added ? 'is-added' : ''}`} onClick={add}>
                {added ? (
                  <>
                    <Paw width={20} /> Added!
                  </>
                ) : (
                  <>
                    <IconBasket width={20} /> Add to basket
                  </>
                )}
              </button>
            </div>
          )}
          {soldOut && (
            <div className="product__soldout">
              <p>
                <strong>This one found a home.</strong> Want one just like it? Ask for a custom piece!
              </p>
              <Link className="btn btn--pink" to={`/custom?ref=${encodeURIComponent(product.name)}`}>
                Ask for a custom one
              </Link>
            </div>
          )}

          <ul className="product__facts">
            <li>
              <Paw /> {product.made_to_order ? 'Made to order just for you' : 'Handmade, ready to go'}
            </li>
            <li>
              <Paw /> Pickup or delivery in person
            </li>
            <li>
              <Paw /> Pay when you get it — no online payment
            </li>
          </ul>

          <details className="product__details">
            <summary>Care instructions</summary>
            <p>
              Hand wash in cold water with a little gentle soap, press (don’t wring) and let it dry flat. Keep away from
              curious cats — they love yarn as much as we do.
            </p>
          </details>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section">
          <div className="section__head">
            <div>
              <span className="eyebrow">you might also like</span>
              <h2 className="section__title">
                More <em>wishes</em>
              </h2>
            </div>
          </div>
          <div className="grid-products">
            {related.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
