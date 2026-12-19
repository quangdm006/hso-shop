import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { timeAgo, timeStr, vnd } from '../services/format';

const STATUS = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Từ chối' };
const BL_TYPE = { username: 'Tài khoản', phone: 'SĐT', bank: 'Số TK', name: 'Họ tên' };
const REJECT_REASONS = ['Chưa nhận được tiền', 'Tên chủ TK không khớp — đã hoàn tiền', 'Thông tin không hợp lệ — đã hoàn tiền'];

export default function Admin() {
  const toast = useToast();
  const [tab, setTab] = useState('orders');
  const [reports, setReports] = useState(null);
  const [orders, setOrders] = useState(null);
  const [bl, setBl] = useState(null);
  const [error, setError] = useState('');
  const [payer, setPayer] = useState({});
  const [viewImg, setViewImg] = useState(null);
  const [confirmFraud, setConfirmFraud] = useState(null);
  const [fraudNote, setFraudNote] = useState('');

  const load = useCallback(() => {
    const fail = (e) => setError(e.message);
    api.reportedListings().then(setReports).catch(fail);
    api.adminOrders().then(setOrders).catch(fail);
    api.getBlacklist().then(setBl).catch(fail);
  }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, msg) => {
    try {
      await fn();
      toast(msg);
      load();
      return true;
    } catch (err) {
      toast(err.message, 'error');
      return false;
    }
  };

  if (error) return <div className="empty">{error}</div>;
  if (!reports || !orders || !bl) return <div className="loading">Đang tải...</div>;

  const pending = orders.filter((o) => o.status === 'pending');
  const revenue = orders.filter((o) => o.status === 'approved').reduce((s, o) => s + o.amount, 0);
  const fraudCount = reports.filter((r) => r.fraudReports > 0 && !r.sellerBanned).length;

  return (
    <>
      <div className="section-head"><h2>🛠️ Quản trị</h2></div>
      <div className="stat-row four">
        <div className="panel stat"><b>{pending.length}</b><span>Đơn chờ duyệt</span></div>
        <div className="panel stat"><b className={fraudCount ? 'red' : ''}>{fraudCount}</b><span>Báo cáo lừa đảo chờ xử lý</span></div>
        <div className="panel stat"><b>{bl.length}</b><span>Mục danh sách đen</span></div>
        <div className="panel stat"><b className="gold">{vnd(revenue)}</b><span>Doanh thu đã duyệt</span></div>
      </div>

      <div className="panel">
        <div className="tabs">
          <button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>💳 Đơn dịch vụ ({pending.length})</button>
          <button className={tab === 'reports' ? 'active' : ''} onClick={() => setTab('reports')}>🚩 Báo cáo ({reports.length})</button>
          <button className={tab === 'blacklist' ? 'active' : ''} onClick={() => setTab('blacklist')}>⛔ Danh sách đen ({bl.length})</button>
        </div>

        {tab === 'orders' && (orders.length === 0 ? <div className="empty">Chưa có đơn nào.</div> : (
          <>
            <p className="muted small">Chỉ duyệt khi đã thấy tiền vào với <b>đúng nội dung (mã CK)</b>. Đơn xác minh: nhập tên chủ tài khoản trên sao kê, hệ thống tự đối chiếu với họ tên khai báo.</p>
            <div className="order-list">
              {orders.map((o) => (
                <div key={o.id} className={`order-item ${o.status}`}>
                  <div className="order-main">
                    <div>
                      <b>{o.code}</b> · {o.listingId ? <Link to={`/nick/${o.listingId}`}>{o.title}</Link> : o.title}
                      <div className="muted small">
                        <Link to={`/nguoi-ban/${o.user}`}>{o.user}</Link> · {timeStr(o.createdAt)} · <b className="gold">{vnd(o.amount)}</b>
                      </div>
                    </div>
                    <span className={`status st-${o.status}`}>{STATUS[o.status]}</span>
                  </div>

                  {o.info && (
                    <table className="table kv compact">
                      <tbody>
                        <tr><td>Họ tên khai báo</td><td><b>{o.info.fullName}</b></td></tr>
                        <tr><td>SĐT (đã OTP)</td><td>{o.info.phone}</td></tr>
                        <tr><td>TK chuyển phí</td><td>{o.info.bankName} · {o.info.bankAccount}</td></tr>
                        {o.info.facebook && <tr><td>Facebook</td><td><a href={o.info.facebook} target="_blank" rel="noreferrer">{o.info.facebook}</a></td></tr>}
                        {o.info.note && <tr><td>Ghi chú</td><td>{o.info.note}</td></tr>}
                        {o.payerName && <tr><td>Tên trên sao kê</td><td className="green">✔ {o.payerName}</td></tr>}
                      </tbody>
                    </table>
                  )}
                  {o.reason && <div className="muted small">Lý do từ chối: {o.reason}</div>}

                  {o.status === 'pending' && (
                    <div className="order-actions">
                      {o.type === 'verify' && (
                        <input placeholder="Tên chủ TK trên sao kê" value={payer[o.id] || ''}
                          onChange={(e) => setPayer({ ...payer, [o.id]: e.target.value })} />
                      )}
                      <button className="btn btn-primary btn-sm"
                        onClick={() => run(() => api.approveOrder(o.id, { payerName: payer[o.id] || '' }), 'Đã duyệt & kích hoạt')}>
                        Duyệt
                      </button>
                      <select className="btn-sm" defaultValue="" onChange={(e) => {
                        const r = e.target.value;
                        e.target.value = '';
                        if (r) run(() => api.rejectOrder(o.id, r), 'Đã từ chối');
                      }}>
                        <option value="" disabled>Từ chối…</option>
                        {REJECT_REASONS.map((r) => <option key={r}>{r}</option>)}
                      </select>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        ))}

        {tab === 'reports' && (reports.length === 0 ? <div className="empty">Không có tin nào bị báo cáo. 🎉</div> : (
          reports.map((it) => (
            <div key={it.id} className={`report-item ${it.fraudReports ? 'fraud' : ''}`}>
              <div className="report-head">
                <div>
                  <Link to={`/nick/${it.id}`}><b>#{it.id} — {it.title}</b></Link>
                  <div className="muted small">
                    Người bán: <Link to={`/nguoi-ban/${it.seller}`}>{it.seller}</Link>
                    {it.sellerVerified && <span className="verified" title="Đã xác minh">✔</span>}
                    {' '}· {vnd(it.price)}
                  </div>
                </div>
                <div className="report-flags">
                  {it.sellerBanned ? <span className="status st-rejected">⛔ Đã khóa người bán</span>
                    : it.hold ? <span className="status st-rejected">Tin đang tạm ẩn</span> : null}
                  <span className="status sold">🚩 {it.reports.length} báo cáo</span>
                </div>
              </div>
              <ul className="report-list">
                {it.reports.map((r, i) => (
                  <li key={i}>
                    <b className={r.fraud ? 'red' : ''}>{r.reason}</b> — {r.by}, {timeAgo(r.time)}
                    {r.amountLost > 0 && <> · mất <b className="red">{vnd(r.amountLost)}</b></>}
                    {r.note && <div className="muted">“{r.note}”</div>}
                    {r.evidence?.length > 0 && (
                      <div className="evidence">
                        {r.evidence.map((src, j) => (
                          <button key={j} type="button" onClick={() => setViewImg(src)}><img src={src} alt={`Bằng chứng ${j + 1}`} /></button>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              {!it.sellerBanned && (
                <div className="row-gap left">
                  {it.fraudReports > 0 && (
                    <button className="btn btn-danger btn-sm" onClick={() => { setConfirmFraud(it); setFraudNote(''); }}>
                      ⛔ Xác nhận lừa đảo
                    </button>
                  )}
                  <button className="btn btn-ghost btn-sm" onClick={() => run(() => api.dismissReports(it.id), 'Đã bác bỏ báo cáo, tin hiện lại')}>
                    Bác bỏ báo cáo{it.hold ? ' & mở lại tin' : ''}
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => run(() => api.deleteListing(it.id), 'Đã xóa tin')}>Xóa tin</button>
                  {it.sellerVerified && (
                    <button className="btn btn-ghost btn-sm" onClick={() => run(() => api.removeVerification(it.seller), 'Đã thu hồi xác minh')}>Thu hồi xác minh</button>
                  )}
                </div>
              )}
            </div>
          ))
        ))}

        {tab === 'blacklist' && (bl.length === 0 ? <div className="empty">Danh sách đen trống.</div> : (
          <div className="table-wrap">
            <p className="muted small">Thông tin trong danh sách đen không thể đăng ký, đăng tin, hay xác minh. Danh sách này chỉ admin thấy.</p>
            <table className="table">
              <thead><tr><th>Loại</th><th>Giá trị</th><th>Lý do</th><th>Thời gian</th><th></th></tr></thead>
              <tbody>
                {bl.map((e) => (
                  <tr key={e.id}>
                    <td>{BL_TYPE[e.type]}</td>
                    <td><b>{e.label}</b></td>
                    <td className="muted">{e.note}</td>
                    <td className="small">{timeStr(e.time)}</td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={() => run(() => api.removeBlacklist(e.id),
                        e.type === 'username' ? 'Đã gỡ & mở khóa tài khoản' : 'Đã gỡ')}>Gỡ</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      {viewImg && (
        <div className="modal-bg" onClick={() => setViewImg(null)}>
          <img className="img-full" src={viewImg} alt="Bằng chứng" />
        </div>
      )}

      {confirmFraud && (
        <div className="modal-bg" onClick={() => setConfirmFraud(null)}>
          <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
            <h3>⛔ Xác nhận <b>{confirmFraud.seller}</b> lừa đảo?</h3>
            <ul className="notes">
              <li>Khóa tài khoản <b>{confirmFraud.seller}</b>, thu hồi huy hiệu xác minh (không hoàn phí).</li>
              <li>Ẩn <b>tất cả</b> tin của người này.</li>
              <li>Đưa username, các SĐT/Zalo trên tin{confirmFraud.sellerVerified ? ', họ tên và số tài khoản đã xác minh' : ''} vào danh sách đen.</li>
            </ul>
            <label htmlFor="fn">Ghi chú (lưu cùng danh sách đen)</label>
            <input id="fn" value={fraudNote} onChange={(e) => setFraudNote(e.target.value)} placeholder={`Lừa đảo (tin #${confirmFraud.id})`} />
            <p className="muted small">Chỉ xác nhận khi bằng chứng rõ ràng. Không gửi thông tin cá nhân của người bán cho nạn nhân — chỉ cung cấp khi công an yêu cầu.</p>
            <div className="row-gap">
              <button className="btn btn-danger" onClick={async () => {
                if (await run(() => api.confirmFraud(confirmFraud.id, fraudNote), 'Đã khóa tài khoản & thêm vào danh sách đen')) setConfirmFraud(null);
              }}>Xác nhận</button>
              <button className="btn btn-ghost" onClick={() => setConfirmFraud(null)}>Hủy</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
