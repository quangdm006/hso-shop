import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <div className="logo"><span className="logo-icon">⚔️</span><span><b>CHỢ</b>NICK HSO</span></div>
          <p className="muted">
            Nơi người chơi Hiệp Sĩ Online đăng tin mua bán nick. Website chỉ đăng tin, không tham gia và không
            chịu trách nhiệm về giao dịch giữa người mua và người bán.
          </p>
        </div>
        <div>
          <h4>Chợ nick</h4>
          <Link to="/nick">Xem tất cả tin</Link>
          <Link to="/dang-tin">Đăng tin bán</Link>
          <Link to="/tin-cua-toi">Tin của tôi</Link>
        </div>
        <div>
          <h4>Hỗ trợ</h4>
          <a href="#">Nội quy đăng tin</a>
          <a href="#">Mẹo giao dịch an toàn</a>
          <a href="#">Liên hệ quản trị</a>
        </div>
      </div>
      <div className="container copyright">
        © {new Date().getFullYear()} Chợ Nick HSO. Không phải trang chính thức của nhà phát hành game.
      </div>
    </footer>
  );
}
