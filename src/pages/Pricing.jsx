import { Link } from 'react-router-dom';
import { PROMO_PACKAGES, VERIFY_PLAN } from '../data/mock';
import { vnd } from '../services/format';
import VerifiedBadge from '../components/VerifiedBadge';

const FAQ = [
  ['Thanh toán thế nào?', 'Chuyển khoản ngân hàng với nội dung là mã đơn. Admin đối soát và kích hoạt gói, thường trong vài phút đến vài giờ.'],
  ['Mua VIP khi tin đang VIP?', 'Thời gian VIP được cộng dồn vào thời gian còn lại.'],
  ['Tin đã bán thì sao?', 'Tin đã đánh dấu “Đã bán” không hiện ở mục VIP nữa. Không hoàn tiền phần thời gian còn lại.'],
  ['Xác minh gồm những gì?', 'Xác thực SĐT bằng OTP, sau đó chuyển phí từ tài khoản ngân hàng đứng tên chính bạn. Admin đối chiếu tên chủ tài khoản trên sao kê với họ tên khai báo, khớp mới cấp huy hiệu.'],
  ['Huy hiệu có bảo đảm người bán uy tín không?', 'Không. Huy hiệu chỉ xác nhận người bán là người thật, truy vết được. Luôn kiểm tra acc trước khi trả tiền.'],
  ['Người bán có huy hiệu mà lừa đảo thì sao?', 'Báo cáo “Lừa đảo” kèm bằng chứng: tin bị tạm ẩn ngay. Nếu xác định lừa đảo, tài khoản bị khóa, huy hiệu bị thu hồi, họ tên / SĐT / số tài khoản bị đưa vào danh sách đen và được cung cấp cho công an khi có yêu cầu.'],
];

export default function Pricing() {
  return (
    <>
      <div className="center">
        <h1>💎 Bảng giá dịch vụ</h1>
        <p className="muted">Đăng tin luôn <b>miễn phí</b>. Các gói dưới đây giúp tin của bạn được nhiều người xem hơn.</p>
      </div>

      <div className="price-grid">
        {PROMO_PACKAGES.map((p) => (
          <div key={p.id} className={`card price-card ${p.best ? 'best' : ''}`}>
            {p.best && <span className="best-label">Đáng mua nhất</span>}
            <span className="service-icon">{p.icon}</span>
            <h3>{p.name}</h3>
            <div className="price-big">{vnd(p.price)}</div>
            <p className="muted small">{p.desc}</p>
            <ul className="perks">{p.perks.map((x) => <li key={x}>{x}</li>)}</ul>
            <Link to="/tin-cua-toi" className={`btn btn-block ${p.best ? 'btn-primary' : 'btn-ghost'}`}>Chọn tin để áp dụng</Link>
          </div>
        ))}
      </div>

      <div className="panel verify-promo">
        <div>
          <h2><VerifiedBadge label explain /> &nbsp;Xác minh danh tính</h2>
          <ul className="perks">{VERIFY_PLAN.perks.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="muted small">Yêu cầu: xác thực SĐT bằng OTP + chuyển phí từ tài khoản ngân hàng <b>đứng tên chính bạn</b>.</p>
        </div>
        <div className="center">
          <div className="price-big">{vnd(VERIFY_PLAN.price)}</div>
          <p className="muted small">/ {VERIFY_PLAN.days} ngày</p>
          <Link to="/xac-minh" className="btn btn-primary">Xác minh ngay</Link>
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">❓ Câu hỏi thường gặp</div>
        <dl className="faq">
          {FAQ.map(([q, a]) => (
            <div key={q}><dt>{q}</dt><dd className="muted">{a}</dd></div>
          ))}
        </dl>
      </div>
    </>
  );
}
