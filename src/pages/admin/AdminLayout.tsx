import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { CatPeek, Paw } from '../../art/Critters';
import { Loader } from '../../components/Bits';
import { IconBox, IconHome, IconLogout, IconStar, IconWand } from '../../components/Icons';
import { Logo } from '../../components/Layout';
import { store, type AdminUser } from '../../lib/store';

interface AdminCtx {
  admin: AdminUser;
  signOut(): Promise<void>;
  badges: { orders: number; requests: number };
  refreshBadges(): void;
}
const Ctx = createContext<AdminCtx | null>(null);
export const useAdmin = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAdmin outside AdminLayout');
  return c;
};

const NAV = [
  { to: '/admin', label: 'Overview', icon: <IconHome />, end: true },
  { to: '/admin/orders', label: 'Orders', icon: <IconBox />, badge: 'orders' as const },
  { to: '/admin/products', label: 'Products', icon: <IconStar /> },
  { to: '/admin/requests', label: 'Wishes', icon: <IconWand />, badge: 'requests' as const },
];

export default function AdminLayout() {
  const [admin, setAdmin] = useState<AdminUser | null | undefined>(undefined);
  const [badges, setBadges] = useState({ orders: 0, requests: 0 });
  const location = useLocation();

  useEffect(() => {
    store.getAdmin().then(setAdmin, () => setAdmin(null));
  }, []);

  const refreshBadges = useCallback(() => {
    Promise.all([store.listOrders(), store.listCustomRequests()])
      .then(([o, r]) =>
        setBadges({ orders: o.filter((x) => x.status === 'new').length, requests: r.filter((x) => x.status === 'new').length }),
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (admin) refreshBadges();
  }, [admin, location.pathname, refreshBadges]);

  useEffect(() => {
    document.title = 'Admin · Wool Wishes';
  }, [location.pathname]);

  if (admin === undefined) return <Loader text="checking the lab door…" />;
  if (admin === null) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;

  const signOut = async () => {
    await store.signOut();
    setAdmin(null);
  };

  return (
    <Ctx.Provider value={{ admin, signOut, badges, refreshBadges }}>
      <div className="admin">
        <aside className="admin__side">
          <Logo small />
          <span className="admin__tag mono">control_panel.exe</span>
          <nav className="admin__nav" aria-label="Admin">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="admin__link">
                {n.icon}
                <span>{n.label}</span>
                {n.badge && badges[n.badge] > 0 && <span className="admin__badge">{badges[n.badge]}</span>}
              </NavLink>
            ))}
          </nav>
          <div className="admin__side-foot">
            <CatPeek className="admin__side-cat" />
            <Link to="/" className="btn btn--milk btn--sm btn--block">
              View shop
            </Link>
            <button className="btn btn--ghost btn--sm btn--block" onClick={signOut}>
              <IconLogout width={18} /> Log out
            </button>
          </div>
        </aside>

        <div className="admin__main">
          <header className="admin__top">
            <div className="admin__hello">
              <Paw className="admin__hello-paw" />
              <span>
                hi boss <span className="muted">· {admin.email}</span>
              </span>
            </div>
            {store.mode === 'demo' && (
              <span className="demo-flag" title="Data is saved in this browser only until Supabase is connected">
                demo mode · saved in this browser
              </span>
            )}
            <button className="icon-btn admin__logout-sm" onClick={signOut} aria-label="Log out">
              <IconLogout />
            </button>
          </header>
          <div className="admin__content">
            <Outlet />
          </div>
        </div>

        <nav className="admin__tabs" aria-label="Admin">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="admin__tab">
              {n.icon}
              <span>{n.label}</span>
              {n.badge && badges[n.badge] > 0 && <span className="admin__badge">{badges[n.badge]}</span>}
            </NavLink>
          ))}
        </nav>
      </div>
    </Ctx.Provider>
  );
}

export function AdminHead({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="admin-head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {children && <div className="admin-head__actions">{children}</div>}
    </div>
  );
}

/** Two-step delete button: no browser pop-ups, just an inline "sure?" */
export function ConfirmButton({ onConfirm, label = 'Delete', children }: { onConfirm: () => void; label?: string; children?: ReactNode }) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const t = setTimeout(() => setAsking(false), 4000);
    return () => clearTimeout(t);
  }, [asking]);
  return asking ? (
    <span className="confirm">
      <span className="confirm__q">sure?</span>
      <button className="btn btn--danger btn--sm" onClick={onConfirm}>
        yes, {label.toLowerCase()}
      </button>
      <button className="btn btn--ghost btn--sm" onClick={() => setAsking(false)}>
        no
      </button>
    </span>
  ) : (
    <button className="btn btn--ghost btn--sm" onClick={() => setAsking(true)}>
      {children ?? label}
    </button>
  );
}
