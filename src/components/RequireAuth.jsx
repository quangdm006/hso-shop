import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RequireAuth({ children }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <div className="loading">Đang tải...</div>;
  if (!user) return <Navigate to="/dang-nhap" state={{ from: loc.pathname }} replace />;
  return children;
}
