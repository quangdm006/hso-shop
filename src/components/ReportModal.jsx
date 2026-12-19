import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FRAUD_REASON, REPORT_REASONS } from '../data/mock';
import { api } from '../services/api';
import { compressImage } from '../services/image';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const MAX_EVIDENCE = 4;

export default function ReportModal({ id, onClose, onReported }) {
  const { user } = useAuth();
  const toast = useToast();
  const fileRef = useRef();
  const [reason, setReason] = useState(REPORT_REASONS[1]);
  const [note, setNote] = useState('');
  const [amountLost, setAmountLost] = useState('');
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(null);
  const fraud = reason === FRAUD_REASON;

  const addFiles = async (files) => {
    try {
      const imgs = await Promise.all([...files].slice(0, MAX_EVIDENCE - evidence.length).map((f) => compressImage(f, 1100, 0.75)));
      setEvidence((e) => [...e, ...imgs]);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      fileRef.current.value = '';
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.reportListing(id, { reason, note, evidence: fraud ? evidence : [], amountLost: fraud ? amountLost : '' });
      setDone(res);
      onReported?.(res);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="modal-bg" onClick={onClose}>
        <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
          <h3>✅ Đã gửi báo cáo</h3>
          {done.hidden ? (
            <>
              <p>Tin <b>#{id}</b> đã được <b>tạm ẩn</b> trong lúc admin kiểm tra. Nếu xác định lừa đảo, tài khoản người bán sẽ bị khóa và đưa vào danh sách đen.</p>
              <div className="warn-panel panel">
                <b>Bạn nên làm ngay:</b>
                <ol className="notes mt-sm">
                  <li>Giữ lại toàn bộ bằng chứng: đoạn chat, biên lai chuyển khoản, số tài khoản/SĐT người nhận.</li>
                  <li>Liên hệ ngân hàng của bạn để báo giao dịch lừa đảo (có thể yêu cầu phong tỏa tài khoản nhận).</li>
                  <li><b>Trình báo công an</b> nơi cư trú. Website sẽ cung cấp thông tin danh tính người bán (nếu đã xác minh) khi cơ quan công an yêu cầu chính thức.</li>
                </ol>
              </div>
            </>
          ) : (
            <p>Cảm ơn bạn! Admin sẽ xem xét báo cáo.</p>
          )}
          <div className="row-gap"><button className="btn btn-primary" onClick={onClose}>Đóng</button></div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-bg" onClick={() => !loading && onClose()}>
      <form className="modal modal-wide form" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h3>🚩 Báo cáo tin #{id}</h3>
        <div className="radio-list">
          {REPORT_REASONS.map((r) => (
            <label key={r} className={`check ${r === FRAUD_REASON ? 'red' : ''}`}>
              <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} /> {r}
            </label>
          ))}
        </div>

        {fraud && !user ? (
          <div className="alert">
            Cần <Link to="/dang-nhap" onClick={onClose}>đăng nhập</Link> để báo cáo lừa đảo, để admin liên hệ lại và tránh báo cáo bừa.
          </div>
        ) : (
          <>
            {fraud && (
              <p className="muted small">
                Báo cáo lừa đảo sẽ <b>tạm ẩn tin ngay</b>. Báo cáo sai sự thật có thể khiến tài khoản của bạn bị khóa.
              </p>
            )}
            <label htmlFor="note">{fraud ? 'Mô tả sự việc *' : 'Chi tiết (không bắt buộc)'}</label>
            <textarea id="note" rows={fraud ? 4 : 3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000}
              placeholder={fraud ? 'Bạn đã chuyển tiền khi nào, bao nhiêu, qua tài khoản nào; người bán làm gì sau đó...' : ''} />

            {fraud && (
              <>
                <label htmlFor="lost">Số tiền bị mất (đ)</label>
                <input id="lost" type="number" min={0} step={1000} value={amountLost} onChange={(e) => setAmountLost(e.target.value)} />
                <label>Ảnh bằng chứng * ({evidence.length}/{MAX_EVIDENCE})</label>
                <div className="upload-grid small-grid">
                  {evidence.map((src, i) => (
                    <div key={i} className="upload-item">
                      <img src={src} alt={`Bằng chứng ${i + 1}`} />
                      <button type="button" className="remove" onClick={() => setEvidence(evidence.filter((_, j) => j !== i))}>✕</button>
                    </div>
                  ))}
                  {evidence.length < MAX_EVIDENCE && (
                    <button type="button" className="upload-add" onClick={() => fileRef.current.click()}>＋ Thêm ảnh</button>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files)} />
                <p className="muted small">Ảnh đoạn chat với người bán, biên lai chuyển khoản... Chỉ admin xem được.</p>
              </>
            )}
          </>
        )}

        <div className="row-gap">
          <button className="btn btn-danger" disabled={loading || (fraud && !user)}>{loading ? 'Đang gửi...' : 'Gửi báo cáo'}</button>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>Hủy</button>
        </div>
      </form>
    </div>
  );
}
