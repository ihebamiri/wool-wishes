import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CatPeek } from '../../art/Critters';
import { Window } from '../../components/Bits';
import { PawTrails } from '../../components/PawTrails';
import { useDocumentTitle } from '../../lib/hooks';
import { store } from '../../lib/store';

export default function Login() {
  useDocumentTitle('Admin login');
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/admin';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [peek, setPeek] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await store.signIn(email, password);
      navigate(from.startsWith('/admin') && from !== '/admin/login' ? from : '/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <PawTrails />
      <div className="login__wrap">
        {/* the cat politely ducks down while you type your password */}
        <CatPeek className={`login__cat ${peek ? 'is-shy' : ''}`} />
        <Window title="admin.exe" tone="pink" className="login__window">
          <form className="form-grid" onSubmit={submit}>
            <div>
              <h1 className="login__title">The lab door</h1>
              <p className="muted">Only the maker gets in. Meow.</p>
            </div>
            <label className="field">
              <span className="field__label">Email</span>
              <input
                className="input"
                type="email"
                autoComplete="username"
                required={store.mode === 'supabase'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field__label">Password</span>
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onFocus={() => setPeek(true)}
                onBlur={() => setPeek(false)}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {store.mode === 'demo' && (
              <p className="demo-flag" style={{ justifySelf: 'start' }}>
                demo mode · password: meow
              </p>
            )}
            {error && <p className="alert">{error}</p>}
            <button className="btn btn--ink btn--block" disabled={busy}>
              {busy ? 'Opening…' : 'Open the lab'}
            </button>
            <Link to="/" className="backlink" style={{ justifySelf: 'center', margin: 0 }}>
              back to the shop
            </Link>
          </form>
        </Window>
      </div>
    </div>
  );
}
