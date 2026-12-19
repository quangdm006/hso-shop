import { useState } from 'react';
import { BADGE_EXPLAIN } from '../data/mock';

/**
 * Huy hiệu "Đã xác minh danh tính".
 * - label: hiện chữ bên cạnh dấu ✔
 * - explain: bấm vào để xem huy hiệu nghĩa là gì / KHÔNG nghĩa là gì
 *   (không dùng explain bên trong <Link>, vì bấm sẽ chuyển trang).
 */
export default function VerifiedBadge({ show = true, label = false, explain = false }) {
  const [open, setOpen] = useState(false);
  if (!show) return null;
  const badge = (
    <span className={`verified ${label ? 'with-label' : ''}`} title="Đã xác minh danh tính — không phải bảo đảm giao dịch">
      ✔{label && <span> Đã xác minh danh tính</span>}
    </span>
  );
  if (!explain) return badge;
  return (
    <>
      <button type="button" className="badge-btn" onClick={() => setOpen(true)} aria-label="Huy hiệu này nghĩa là gì?">
        {badge}<span className="badge-q">?</span>
      </button>
      {open && (
        <div className="modal-bg" onClick={() => setOpen(false)}>
          <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
            <h3><span className="verified with-label">✔ Đã xác minh danh tính</span> nghĩa là gì?</h3>
            <p className="green"><b>Huy hiệu cho biết:</b></p>
            <ul className="perks">{BADGE_EXPLAIN.does.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="red"><b>Huy hiệu KHÔNG có nghĩa là:</b></p>
            <ul className="perks no">{BADGE_EXPLAIN.doesNot.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="muted small">Luôn kiểm tra acc trước khi chuyển tiền. Bị lừa? Hãy dùng nút “Báo cáo” trên tin kèm bằng chứng.</p>
            <div className="row-gap"><button className="btn btn-primary" onClick={() => setOpen(false)}>Đã hiểu</button></div>
          </div>
        </div>
      )}
    </>
  );
}
