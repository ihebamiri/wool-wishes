import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { CatPeek, Frog, Heart, LilyPad, Paw, YarnBall } from '../art/Critters';
import { useCart } from '../lib/cart';
import { SHOP } from '../lib/shop';
import { IconBasket, IconClose, IconInsta, IconMenu } from './Icons';
import { PawTrails } from './PawTrails';

const NAV = [
  { to: '/shop', label: 'Shop' },
  { to: '/custom', label: 'Custom order' },
  { to: '/track', label: 'Track order' },
];

export function Logo({ small }: { small?: boolean }) {
  return (
    <Link to="/" className={`logo ${small ? 'logo--small' : ''}`} aria-label={`${SHOP.name} home`}>
      <YarnBall className="logo__yarn" />
      <span className="logo__text">
        <span className="logo__name">
          wool<span className="logo__dot">·</span>wishes
        </span>
        <span className="logo__tag">{SHOP.tagline}</span>
      </span>
    </Link>
  );
}

function BasketButton() {
  const { count, bump } = useCart();
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (!bump || !ref.current) return;
    const el = ref.current;
    el.classList.remove('is-bumped');
    void el.offsetWidth; // restart animation
    el.classList.add('is-bumped');
  }, [bump]);
  return (
    <Link to="/basket" ref={ref} className="basket-btn" aria-label={`Basket, ${count} item${count === 1 ? '' : 's'}`}>
      <IconBasket />
      <span className="basket-btn__label">Basket</span>
      {count > 0 && (
        <span className="basket-btn__count">
          <LilyPad className="basket-btn__pad" />
          <span>{count}</span>
        </span>
      )}
    </Link>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="site-header__inner page">
        <Logo />
        <nav className="site-nav" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className="site-nav__link">
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="site-header__actions">
          <a className="icon-btn hide-sm" href={SHOP.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram">
            <IconInsta />
          </a>
          <BasketButton />
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
            <IconMenu />
          </button>
        </div>
      </div>

      {open && (
        <div className="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="mobile-menu__backdrop" onClick={() => setOpen(false)} />
          <div className="mobile-menu__sheet window">
            <div className="window__bar">
              <span className="window__title">menu.exe</span>
              <button className="mobile-menu__close" onClick={() => setOpen(false)} aria-label="Close menu">
                <IconClose />
              </button>
            </div>
            <nav className="mobile-menu__nav">
              <NavLink to="/" end>
                Home <Paw />
              </NavLink>
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to}>
                  {n.label} <Paw />
                </NavLink>
              ))}
              <NavLink to="/basket">
                Basket <Paw />
              </NavLink>
              <a href={SHOP.instagramUrl} target="_blank" rel="noreferrer">
                @{SHOP.instagram} <IconInsta />
              </a>
            </nav>
            <div className="mobile-menu__frog">
              <Frog accessory="hat" />
              <p className="hand">ribbit! happy shopping</p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <CatPeek className="site-footer__cat" />
      <div className="scallop" style={{ ['--fill' as string]: 'var(--matcha-300)' }} />
      <div className="site-footer__body">
        <div className="page site-footer__grid">
          <div className="site-footer__brand">
            <Logo />
            <p>
              Tiny crochet wishes, made by hand one stitch at a time. Bags, charms, plushies and custom pieces —
              each one a little different, just like you.
            </p>
          </div>
          <div>
            <h4>Shop</h4>
            <ul>
              <li><Link to="/shop">All creations</Link></li>
              <li><Link to="/shop?c=bags">Bags</Link></li>
              <li><Link to="/shop?c=charms">Charms</Link></li>
              <li><Link to="/shop?c=plushies">Plushies</Link></li>
            </ul>
          </div>
          <div>
            <h4>Help</h4>
            <ul>
              <li><Link to="/custom">Custom order</Link></li>
              <li><Link to="/track">Track my order</Link></li>
              <li><Link to="/basket">My basket</Link></li>
            </ul>
          </div>
          <div>
            <h4>Say hi</h4>
            <a className="footer-insta" href={SHOP.instagramUrl} target="_blank" rel="noreferrer">
              <IconInsta /> @{SHOP.instagram}
            </a>
            <p className="site-footer__pay">
              Payment in person, when you get your piece <Heart style={{ color: '#f7c9d3', width: 18, display: 'inline', verticalAlign: '-3px' }} />
            </p>
          </div>
        </div>
        <div className="page site-footer__bottom">
          <span>© {new Date().getFullYear()} {SHOP.name} · made with love & lots of yarn</span>
          <Link to="/admin" className="site-footer__admin">admin</Link>
        </div>
        <div className="site-footer__frog" aria-hidden="true">
          <Frog />
          <LilyPad className="site-footer__pad" />
        </div>
      </div>
    </footer>
  );
}

export function ShopLayout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return (
    <>
      <PawTrails />
      <Header />
      <main className="site-main">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
