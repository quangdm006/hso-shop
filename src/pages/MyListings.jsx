import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ListingThumb, serverName } from '../components/ListingCard';
import PromoteModal from '../components/PromoteModal';
import { dateStr, num, timeAgo, vnd } from '../services/format';

export default function MyListings() {
  const { user } = useAuth();
  const toast = useToast();
  const [list, setList] = useState(null);
  const [pendingIds, setPendingIds] = useState(new Set());
  const [tab, setTab] = useState('selling');
  const [confirmDel, setConfirmDel] = useState(null);
  const [promote, setPromote] = useState(null);

  const load = useCallback(() => {
    api.listListings({ seller: user.username }).then(setList);
    api.myOrders().then((o) =>
      setPendingIds(new Set(o.filter((x) => x.type === 'promo' && x.status === 'pending').map((x) => x.listingId)))
    );
  }, [user.username]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, msg) => {
    try {
      await fn();
      toast(msg);
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  if (!list) return <div className="loading">Đang tải...</div>;
  const shown = list.filter((x) => x.status === tab);
  const count = (s) => list.filter((x) => x.status === s).length;

  return (
    <>
      <div className="section-head">
        <h2>📋 Tin của tôi</h2>
        <Link to="/dang-tin" className="btn btn-primary">＋ Đăng tin mới</Link>
      </div>

      {!user.verified && (
        <div className="panel upsell">
          <span>✔ Xác minh người bán để tin của bạn đáng tin hơn với người mua.</span>
          <Link to="/xac-minh" className="btn btn-ghost btn-sm">Xác minh ngay</Link>
        </div>
      )}

      <div className="panel">
        <div className="tabs">
          <button className={tab === 'selling' ? 'active' : ''} onClick={() => setTab('selling')}>Đang bán ({count('selling')})</button>
          <button className={tab === 'sold' ? 'active' : ''} onClick={() => setTab('sold')}>Đã bán ({count('sold')})</button>
        </div>
        {shown.length === 0 ? (
          <div className="empty">
            {tab === 'selling' ? <>Bạn chưa có tin nào đang bán. <Link to="/dang-tin">Đăng tin ngay</Link></> : 'Chưa có tin đã bán.'}
          </div>
        ) : (
          <div className="my-list">
            {shown.map((it) => (
              <div key={it.id} className="my-item">
                <Link to={`/nick/${it.id}`} className="my-thumb"><ListingThumb item={it} /></Link>
                <div className="my-info">
                  <Link to={`/nick/${it.id}`}><b>{it.title}</b></Link>
                  <div className="muted small">
                    #{it.id} · {serverName(it.server)} · {it.cls} · đăng {timeAgo(it.createdAt)} · 👁 {num(it.views)}
                  </div>
                  <div className="gold"><b>{vnd(it.price)}</b></div>
                  {it.vip && it.status === 'selling' && <div className="small vip-text">⭐ VIP đến {dateStr(it.vipUntil)}</div>}
                  {pendingIds.has(it.id) && <div className="small muted">⏳ Có đơn đẩy tin/VIP chờ duyệt</div>}
                  {it.hold && <div className="red small">⏸️ Đang tạm ẩn do báo cáo lừa đảo — chờ admin xử lý</div>}
                  {it.reports.length > 0 && !it.hold && <div className="red small">🚩 Tin có {it.reports.length} báo cáo</div>}
                </div>
                <div className="my-actions">
                  {it.status === 'selling' && (
                    <button className="btn btn-primary btn-sm" disabled={pendingIds.has(it.id) || !!it.hold} onClick={() => setPromote(it)}>
                      🚀 Đẩy tin / VIP
                    </button>
                  )}
                  <Link to={`/nick/${it.id}/sua`} className="btn btn-ghost btn-sm">Sửa</Link>
                  {it.status === 'selling' ? (
                    <button className="btn btn-sm" onClick={() => run(() => api.setStatus(it.id, 'sold'), 'Đã đánh dấu đã bán')}>Đã bán</button>
                  ) : (
                    <button className="btn btn-sm" onClick={() => run(() => api.setStatus(it.id, 'selling'), 'Đã mở bán lại')}>Bán lại</button>
                  )}
                  <button className="btn btn-danger btn-sm" onClick={() => setConfirmDel(it)}>Xóa</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {promote && <PromoteModal listing={promote} onClose={() => setPromote(null)} onDone={load} />}

      {confirmDel && (
        <div className="modal-bg" onClick={() => setConfirmDel(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Xóa tin #{confirmDel.id}?</h3>
            <p className="muted">{confirmDel.title}</p>
            <p>Tin sẽ bị xóa vĩnh viễn{confirmDel.vip ? ', kể cả thời gian VIP còn lại' : ''}.</p>
            <div className="row-gap">
              <button className="btn btn-danger" onClick={() => { const it = confirmDel; setConfirmDel(null); run(() => api.deleteListing(it.id), 'Đã xóa tin'); }}>Xóa</button>
              <button className="btn btn-ghost" onClick={() => setConfirmDel(null)}>Hủy</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
