import { useMemo, useState } from 'react';
import { Empty, Loader } from '../../components/Bits';
import { IconChat, IconInsta, IconPhone } from '../../components/Icons';
import { dateTime, digitsOnly, timeAgo } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { REQUEST_STATUSES, colorHex } from '../../lib/shop';
import { store } from '../../lib/store';
import { useToast } from '../../lib/toast';
import type { CustomRequest, RequestStatus } from '../../lib/types';
import { AdminHead, ConfirmButton, useAdmin } from './AdminLayout';

const TONE: Record<RequestStatus, string> = {
  new: 'pink',
  discussing: 'sky',
  accepted: 'butter',
  done: 'ink',
  declined: 'milk',
};

export default function Requests() {
  const { data, setData, loading, error } = useLoad(() => store.listCustomRequests(), []);
  const [filter, setFilter] = useState<RequestStatus | 'all'>('all');
  const toast = useToast();
  const { refreshBadges } = useAdmin();

  const list = useMemo(() => (data ?? []).filter((r) => filter === 'all' || r.status === filter), [data, filter]);

  const setStatus = async (r: CustomRequest, status: RequestStatus) => {
    setData((l) => l?.map((x) => (x.id === r.id ? { ...x, status } : x)) ?? null);
    try {
      await store.updateCustomRequest(r.id, { status });
      refreshBadges();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save', 'bad');
    }
  };

  const remove = async (r: CustomRequest) => {
    await store.deleteCustomRequest(r.id);
    setData((l) => l?.filter((x) => x.id !== r.id) ?? null);
    toast('Wish deleted');
    refreshBadges();
  };

  const wa = (phone: string) => {
    const d = digitsOnly(phone);
    return `https://wa.me/${d.length === 8 ? '216' + d : d}`;
  };

  return (
    <>
      <AdminHead title="Custom wishes" sub="Ideas people sent through the custom order form." />
      <div className="chips admin-chips" style={{ marginBottom: 24 }}>
        <button className="chip" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
          All <span className="chip__count">{data?.length ?? 0}</span>
        </button>
        {REQUEST_STATUSES.map((s) => (
          <button key={s.id} className="chip" aria-pressed={filter === s.id} onClick={() => setFilter(s.id)}>
            {s.label} <span className="chip__count">{(data ?? []).filter((r) => r.status === s.id).length}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <Loader />
      ) : error ? (
        <p className="alert">{error}</p>
      ) : list.length === 0 ? (
        <Empty title="No wishes here" art="cat">
          When someone fills the custom order form, it lands here.
        </Empty>
      ) : (
        <div className="wishes">
          {list.map((r) => (
            <article key={r.id} className={`wish ${r.status === 'new' ? 'is-new' : ''}`}>
              <header className="wish__head">
                <div>
                  <strong>{r.name}</strong>
                  <span className="muted mono" title={dateTime(r.created_at)}>
                    {' '}
                    · {timeAgo(r.created_at)}
                  </span>
                </div>
                <span className={`badge badge--${TONE[r.status]}`}>{REQUEST_STATUSES.find((s) => s.id === r.status)?.label}</span>
              </header>
              <div className="wish__body">
                {r.image_url && (
                  <a href={r.image_url} target="_blank" rel="noreferrer" className="wish__img">
                    <img src={r.image_url} alt="Inspiration" loading="lazy" />
                  </a>
                )}
                <div className="wish__text">
                  <span className="badge badge--milk">{r.kind}</span>
                  <p className="wish__idea">{r.idea}</p>
                  <dl className="wish__facts">
                    {r.colors.length > 0 && (
                      <div>
                        <dt>Colours</dt>
                        <dd className="wish__colors">
                          {r.colors.map((c) => (
                            <span key={c} title={c} className="swatch swatch--sm" style={{ ['--c' as string]: colorHex(c) }} />
                          ))}
                          <span className="muted">{r.colors.join(', ')}</span>
                        </dd>
                      </div>
                    )}
                    {r.budget && (
                      <div>
                        <dt>Budget</dt>
                        <dd>{r.budget}</dd>
                      </div>
                    )}
                    {r.deadline && (
                      <div>
                        <dt>When</dt>
                        <dd>{r.deadline}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              </div>
              <footer className="wish__foot">
                <a className="btn btn--milk btn--sm" href={`tel:${r.phone.replace(/\s/g, '')}`}>
                  <IconPhone width={16} /> {r.phone}
                </a>
                <a className="btn btn--sm" href={wa(r.phone)} target="_blank" rel="noreferrer">
                  <IconChat width={16} /> WhatsApp
                </a>
                {r.instagram && (
                  <a className="btn btn--pink btn--sm" href={`https://instagram.com/${r.instagram.replace(/^@/, '')}`} target="_blank" rel="noreferrer">
                    <IconInsta width={16} /> {r.instagram}
                  </a>
                )}
                <span className="order__spacer" />
                <select className="select wish__status" value={r.status} onChange={(e) => setStatus(r, e.target.value as RequestStatus)} aria-label="Status">
                  {REQUEST_STATUSES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <ConfirmButton onConfirm={() => remove(r)} />
              </footer>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
