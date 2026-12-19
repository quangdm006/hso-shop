import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import ListingCard from '../components/ListingCard';
import Filters from '../components/Filters';

const DEFAULTS = { q: '', server: '', cls: '', range: 'all', sort: 'new', includeSold: true, verifiedOnly: false };
const PAGE = 12;

export default function Listings() {
  const [params, setParams] = useSearchParams();
  const filters = {
    ...DEFAULTS,
    ...Object.fromEntries(params),
    includeSold: params.get('includeSold') !== 'false',
    verifiedOnly: params.get('verifiedOnly') === 'true',
  };
  const [list, setList] = useState(null);
  const [shown, setShown] = useState(PAGE);
  const key = params.toString();

  useEffect(() => {
    let alive = true;
    setList(null);
    setShown(PAGE);
    const t = setTimeout(() => api.listListings(filters).then((l) => alive && setList(l)), 200);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = (next) => {
    const p = {};
    for (const [k, v] of Object.entries(next)) if (v !== DEFAULTS[k]) p[k] = String(v);
    setParams(p, { replace: true });
  };

  return (
    <>
      <div className="section-head"><h2>🛒 Chợ nick Hiệp Sĩ Online</h2></div>
      <Filters value={filters} onChange={update} />
      {!list ? (
        <div className="loading">Đang tải...</div>
      ) : list.length === 0 ? (
        <div className="empty">Không có tin nào phù hợp.</div>
      ) : (
        <>
          <p className="muted">{list.length} tin</p>
          <div className="grid">{list.slice(0, shown).map((a) => <ListingCard key={a.id} item={a} />)}</div>
          {shown < list.length && (
            <div className="center">
              <button className="btn btn-ghost" onClick={() => setShown(shown + PAGE)}>Xem thêm</button>
            </div>
          )}
        </>
      )}
    </>
  );
}
