import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { timeAgo, timeStr, vnd } from '../services/format';

const BL_TYPE = { username: 'Tài khoản', phone: 'SĐT / Zalo' };

export default function Admin() {
  const toast = useToast();
  const [tab, setTab] = useState('reports');
  const [reports, setReports] = useState(null);
  const [bl, setBl] = useState(null);
  const [error, setError] = useState('');
  const [viewImg, setViewImg] = useState(null);
  const [confirmFraud, setConfirmFraud] = useState(null);
  const [fraudNote, setFraudNote] = useState('');

  const load = useCallback(() => {
    const fail = (e) => setError(e.message);
    api.reportedListings().then(setReports).catch(fail);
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
  if (!reports || !bl) return <div className="loading">Đang tải...</div>;

  const fraudCount = reports.filter((r) => r.fraudReports > 0 && !r.sellerBanned).length;

  return (
    <>
      <div className="section-head"><h2>🛠️ Quản trị</h2></div>
      <div className="stat-row">
        <div className="panel stat"><b className={fraudCount ? 'red' : ''}>{fraudCount}</b><span>Báo cáo lừa đảo chờ xử lý</span></div>
        <div className="panel stat"><b>{reports.length}</b><span>Tin bị báo cáo</span></div>
        <div className="panel stat"><b>{bl.length}</b><span>Mục danh sách đen</span></div>
      </div>

      <div className="panel">
        <div className="tabs">
          <button className={tab === 'reports' ? 'active' : ''} onClick={() => setTab('reports')}>🚩 Báo cáo ({reports.length})</button>
          <button className={tab === 'blacklist' ? 'active' : ''} onClick={() => setTab('blacklist')}>⛔ Danh sách đen ({bl.length})</button>
        </div>

        {tab === 'reports' && (reports.length === 0 ? <div className="empty">Không có tin nào bị báo cáo. 🎉</div> : (
          reports.map((it) => (
            <div key={it.id} className={`report-item ${it.fraudReports ? 'fraud' : ''}`}>
              <div className="report-head">
                <div>
                  <Link to={`/nick/${it.id}`}><b>#{it.id} — {it.title}</b></Link>
                  <div className="muted small">
                    Người bán: <Link to={`/nguoi-ban/${it.seller}`}>{it.seller}</Link>
                    {' '}· {vnd(it.price)}
                  </div>
                </div>
                <div className="report-flags">
                  {it.sellerBanned ? <span className="status sold">⛔ Đã khóa người bán</span>
                    : it.hold ? <span className="status sold">Tin đang tạm ẩn</span> : null}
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
                </div>
              )}
            </div>
          ))
        ))}

        {tab === 'blacklist' && (bl.length === 0 ? <div className="empty">Danh sách đen trống.</div> : (
          <div className="table-wrap">
            <p className="muted small">Thông tin trong danh sách đen không thể dùng để đăng ký hay đăng tin. Danh sách này chỉ admin thấy.</p>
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
              <li>Khóa tài khoản <b>{confirmFraud.seller}</b>.</li>
              <li>Ẩn <b>tất cả</b> tin của người này.</li>
              <li>Đưa username, các SĐT/Zalo trên tin và trong hồ sơ vào danh sách đen.</li>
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
