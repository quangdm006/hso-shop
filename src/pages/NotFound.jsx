import { Link } from 'react-router-dom';
export default function NotFound() {
  return (
    <div className="empty">
      <h2>404 — Không tìm thấy trang</h2>
      <Link to="/" className="btn btn-primary">Về trang chủ</Link>
    </div>
  );
}
