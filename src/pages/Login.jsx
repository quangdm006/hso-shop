import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const loc = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(form);
      toast('Đăng nhập thành công');
      nav(loc.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      <form className="panel form" onSubmit={submit}>
        <h2>Đăng nhập</h2>
        <label htmlFor="u">Tên đăng nhập</label>
        <input id="u" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required autoFocus />
        <label htmlFor="p">Mật khẩu</label>
        <input id="p" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={loading}>
          {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
        <p className="muted center">Chưa có tài khoản? <Link to="/dang-ky" state={loc.state}>Đăng ký ngay</Link></p>
      </form>
    </div>
  );
}
