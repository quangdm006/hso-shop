import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ListingThumb, serverFull } from '../components/ListingCard';
import ReportModal from '../components/ReportModal';
import PromoteModal from '../components/PromoteModal';
import VerifiedBadge from '../components/VerifiedBadge';
import { dateStr, num, timeAgo, vnd } from '../services/format';

const zaloLink = (z) => `https://zalo.me/${z.replace(/\D/g, '')}`;

export default function ListingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [item, setItem] = useState(undefined);
  const [seller, setSeller] = useState(null);
  const [active, setActive] = useState(0);
  const [reveal, setReveal] = useState(false);
  const [report, setReport] = useState(false);
  const [promote, setPromote] = useState(false);

  useEffect(() => {
    setItem(undefined);
    setActive(0);
    setReveal(false);
    api.getListing(id, { countView: true }).then((it) => {
      setItem(it);
      if (it && !it.hidden) api.getSeller(it.seller).then(setSeller);
    });
  }, [id]);

  useEffect(() => {
    document.body.classList.add('has-cta');
    return () => document.body.classList.remove('has-cta');
  }, []);

  if (item === undefined) return <div className="loading">Đang tải...</div>;
  if (!item) return <div className="empty">Tin không tồn tại hoặc đã bị xóa. <Link to="/nick">Quay lại chợ</Link></div>;
  if (item.hidden)
    return (
      <div className="empty">
        <h2>{item.banned ? '⛔ Người bán đã bị khóa' : '⏸️ Tin đang tạm ẩn'}</h2>
        <p>
          {item.banned
            ? 'Tài khoản người bán đã bị khóa do vi phạm (lừa đảo). Không giao dịch với người này.'
            : `Tin #${item.id} đang tạm ẩn để admin kiểm tra một báo cáo lừa đảo.`}
        </p>
        <Link to="/nick" className="btn btn-primary">Quay lại chợ</Link>
      </div>
    );

  const isOwner = user && (user.username === item.seller || user.isAdmin);
  const c = item.contact;
  const mask = (s) => (reveal ? s : s.slice(0, 4) + '•••' + s.slice(-2));

  return (
    <>
      <p className="breadcrumb"><Link to="/nick">Chợ nick</Link> / Tin #{item.id}</p>
      {item.sellerBanned && <div className="alert">⛔ Người bán đã bị khóa do lừa đảo. Tin chỉ còn hiện với chủ tin / admin.</div>}
      {item.hold && !item.sellerBanned && (
        <div className="alert warn">
          ⏸️ Tin đang <b>tạm ẩn</b> vì có báo cáo lừa đảo, người mua không thấy tin này cho tới khi admin xử lý.
          {!user?.isAdmin && ' Nếu báo cáo sai, hãy liên hệ quản trị kèm bằng chứng giao dịch.'}
        </div>
      )}
      <div className="two-col wide-left">
        <div className="panel">
          <ListingThumb item={item} src={item.images[active] ?? null} />
          {item.images.length > 1 && (
            <div className="thumbs">
              {item.images.map((src, i) => (
                <button key={i} className={i === active ? 'active' : ''} onClick={() => setActive(i)}>
                  <img src={src} alt={`Ảnh ${i + 1}`} />
                </button>
              ))}
            </div>
          )}
          <h2 className="mt">{item.title}</h2>
          <p className="muted small">
            Mã tin #{item.id} · Đăng {timeAgo(item.createdAt)} · 👁 {num(item.views)} lượt xem
          </p>
          <table className="table kv">
            <tbody>
              <tr><td>Server</td><td>{serverFull(item.server)}</td></tr>
              <tr><td>Phái</td><td>{item.cls}</td></tr>
              <tr><td>Level</td><td>{item.level}</td></tr>
              {item.gear && <tr><td>Trang bị</td><td>{item.gear}</td></tr>}
              {item.pet && <tr><td>Thú cưỡi</td><td>{item.pet}</td></tr>}
            </tbody>
          </table>
          {item.desc && (
            <>
              <h3 className="mt">Mô tả</h3>
              <p className="pre">{item.desc}</p>
            </>
          )}
        </div>

        <div className="stack sticky">
          <div className="panel">
            <div className="price-big">{vnd(item.price)}</div>
            {item.negotiable && <p className="muted">Có thương lượng</p>}
            {item.status === 'sold' && <p className="status sold">Người bán đã đánh dấu ĐÃ BÁN</p>}

            <div className="contact">
              {c.zalo && (
                <a className="btn btn-zalo btn-block" href={reveal ? zaloLink(c.zalo) : undefined}
                  target="_blank" rel="noreferrer" onClick={() => setReveal(true)}>
                  💬 Zalo: {mask(c.zalo)}
                </a>
              )}
              {c.phone && (
                <a className="btn btn-primary btn-block" href={reveal ? `tel:${c.phone}` : undefined}
                  onClick={() => setReveal(true)}>
                  📞 {reveal ? c.phone : `${mask(c.phone)} — Bấm để hiện số`}
                </a>
              )}
              {c.facebook && (
                <a className="btn btn-fb btn-block" href={c.facebook} target="_blank" rel="noreferrer nofollow">
                  📘 Facebook người bán
                </a>
              )}
            </div>

            {isOwner ? (
              <div className="stack-sm mt">
                {item.status === 'selling' && !item.hold && (
                  <button className="btn btn-primary btn-block" onClick={() => setPromote(true)}>🚀 Đẩy tin / VIP</button>
                )}
                <Link to={`/nick/${item.id}/sua`} className="btn btn-ghost btn-block">✏️ Sửa tin</Link>
              </div>
            ) : (
              <button className="link-btn danger mt" onClick={() => setReport(true)}>🚩 Báo cáo tin này</button>
            )}
          </div>

          <div className="panel">
            <div className="seller">
              <span className="avatar">{item.seller[0].toUpperCase()}</span>
              <div>
                <Link to={`/nguoi-ban/${item.seller}`}><b>{item.seller}</b></Link> <VerifiedBadge show={item.sellerVerified} label explain />
                {seller && (
                  <div className="muted small">
                    Tham gia {dateStr(seller.createdAt)} · {seller.total} tin
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="panel warn-panel">
            <b>⚠️ Lưu ý khi mua</b>
            <ul className="notes mt-sm">
              <li>Website chỉ đăng tin, <b>không giữ tiền</b> và không chịu trách nhiệm giao dịch.</li>
              <li>Không chuyển tiền trước khi kiểm tra acc.</li>
              <li>Huy hiệu ✔ chỉ xác nhận danh tính người bán, <b>không</b> bảo đảm giao dịch.</li>
              <li>Bị lừa? Bấm “Báo cáo” và chọn “Lừa đảo” kèm bằng chứng, tin sẽ bị tạm ẩn ngay.</li>
              <li>Acc giá trị cao nên dùng trung gian uy tín.</li>
            </ul>
          </div>
        </div>
      </div>
      {!isOwner && item.status !== 'sold' && (c.zalo || c.phone || c.facebook) && (
        <div className="mobile-cta">
          <span className="price">{vnd(item.price)}</span>
          {c.zalo && (
            <a className="btn btn-zalo" href={reveal ? zaloLink(c.zalo) : undefined} target="_blank" rel="noreferrer"
              onClick={() => setReveal(true)}>
              💬 {reveal ? 'Mở Zalo' : 'Zalo'}
            </a>
          )}
          {c.phone ? (
            <a className="btn btn-primary" href={reveal ? `tel:${c.phone}` : undefined} onClick={() => setReveal(true)}>
              📞 {reveal ? c.phone : 'Gọi'}
            </a>
          ) : !c.zalo && c.facebook && (
            <a className="btn btn-fb" href={c.facebook} target="_blank" rel="noreferrer nofollow">📘 Facebook</a>
          )}
        </div>
      )}
      {report && <ReportModal id={item.id} onClose={() => setReport(false)} onReported={(r) => r.hidden && setItem({ ...item, hold: { since: Date.now() } })} />}
      {promote && <PromoteModal listing={item} onClose={() => setPromote(false)} />}
    </>
  );
}
