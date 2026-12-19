import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Header() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const close = () => setOpen(false);

  const links = [
    { to: '/', label: 'Trang chủ', end: true },
    { to: '/nick', label: 'Chợ nick' },
    { to: '/bang-gia', label: 'Bảng giá' },
    ...(user ? [{ to: '/tin-cua-toi', label: 'Tin của tôi' }, { to: '/tai-khoan', label: 'Tài khoản' }] : []),
    ...(user?.isAdmin ? [{ to: '/admin', label: 'Quản trị' }] : []),
  ];

  return (
    <header className="header">
      <div className="topbar">
        <div className="container topbar-inner">
          <span>📢 Đăng tin bán nick Hiệp Sĩ Online miễn phí</span>
          <span className="hide-sm">⚠️ Không chuyển tiền trước khi kiểm tra acc</span>
        </div>
      </div>
      <div className="container header-inner">
        <Link to="/" className="logo" onClick={close}>
          <span className="logo-icon">⚔️</span>
          <span>
            <b>CHỢ</b>NICK HSO
            <small>Hiệp Sĩ Online</small>
          </span>
        </Link>

        <nav className={`nav ${open ? 'open' : ''}`}>
          {links.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={close}>{n.label}</NavLink>
          ))}
          {user ? (
            <button className="nav-logout" onClick={() => { logout(); close(); nav('/'); }}>
              Đăng xuất ({user.username})
            </button>
          ) : (
            <>
              <NavLink to="/dang-nhap" onClick={close}>Đăng nhập</NavLink>
              <NavLink to="/dang-ky" onClick={close}>Đăng ký</NavLink>
            </>
          )}
        </nav>

        <div className="user-box">
          <Link to="/dang-tin" className="btn btn-primary btn-sm" onClick={close}>＋ Đăng tin</Link>
          <button className="burger" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
        </div>
      </div>
    </header>
  );
}
