import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { SERVERS } from '../data/mock';
import ForumNews from '../components/ForumNews';
import ListingCard from '../components/ListingCard';

const STEPS = [
  { icon: '📝', title: 'Đăng ký tài khoản', desc: 'Miễn phí, chỉ mất 30 giây.' },
  { icon: '📸', title: 'Đăng tin bán nick', desc: 'Nhập thông tin, ảnh và cách liên hệ.' },
  { icon: '💬', title: 'Người mua liên hệ', desc: 'Hai bên trao đổi trực tiếp qua Zalo/SĐT.' },
];

const SAFETY = [
  'Kiểm tra acc kỹ (đăng nhập thử, xem đồ) trước khi chuyển tiền.',
  'Ưu tiên giao dịch qua trung gian uy tín với acc giá trị cao.',
  'Đổi mật khẩu, email, SĐT ngay sau khi nhận acc.',
  'Thấy dấu hiệu lừa đảo, hãy bấm “Báo cáo” trên tin.',
];

export default function Home() {
  const [latest, setLatest] = useState(null);
  const [vips, setVips] = useState([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    api.listListings({ includeSold: false }).then((l) => {
      setTotal(l.length);
      setVips(l.filter((x) => x.vip).slice(0, 8));
      setLatest(l.filter((x) => !x.vip).slice(0, 8));
    });
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <span className="badge">📢 Đăng tin miễn phí</span>
          <h1>Chợ mua bán <span className="gold">nick Hiệp Sĩ Online</span></h1>
          <p>Đăng bán nick của bạn trong 1 phút. Người mua xem tin và liên hệ trực tiếp với bạn, không qua trung gian.</p>
          <div className="hero-actions">
            <Link to="/dang-tin" className="btn btn-primary btn-lg">＋ Đăng tin bán nick</Link>
            <Link to="/nick" className="btn btn-ghost btn-lg">Tìm nick để mua</Link>
          </div>
          <div className="hero-stats">
            <div><b>{total}</b><span>Tin đang bán</span></div>
            <div><b>{SERVERS.length}</b><span>Server</span></div>
            <div><b>0đ</b><span>Phí đăng tin</span></div>
          </div>
        </div>
        <div className="hero-art" aria-hidden>
          <div className="hero-emblem">⚔️</div>
        </div>
      </section>

      <section className="steps">
        {STEPS.map((s, i) => (
          <div key={s.title} className="card step-card">
            <span className="step-no">{i + 1}</span>
            <span className="service-icon">{s.icon}</span>
            <h3>{s.title}</h3>
            <p className="muted">{s.desc}</p>
          </div>
        ))}
      </section>

      {vips.length > 0 && (
        <section className="vip-section">
          <div className="section-head">
            <h2>⭐ Tin VIP</h2>
            <Link to="/bang-gia">Đưa tin của bạn lên đây →</Link>
          </div>
          <div className="grid">{vips.map((a) => <ListingCard key={a.id} item={a} />)}</div>
        </section>
      )}

      <section>
        <div className="section-head">
          <h2>🆕 Tin mới đăng</h2>
          <Link to="/nick">Xem tất cả →</Link>
        </div>
        {!latest ? (
          <div className="loading">Đang tải...</div>
        ) : (
          <div className="grid">{latest.map((a) => <ListingCard key={a.id} item={a} />)}</div>
        )}
      </section>

      <div className="two-col">
        <div className="panel warn-panel">
          <div className="panel-title">🛡️ Giao dịch an toàn</div>
          <ul className="notes">{SAFETY.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
        <ForumNews />
      </div>
    </>
  );
}
