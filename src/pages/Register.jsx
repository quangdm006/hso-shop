import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const loc = useLocation();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError('Mật khẩu nhập lại không khớp.');
    setLoading(true);
    setError('');
    try {
      await register(form);
      toast('Tạo tài khoản thành công');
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
        <h2>Đăng ký tài khoản</h2>
        <label htmlFor="u">Tên đăng nhập</label>
        <input id="u" value={form.username} onChange={set('username')} required autoFocus />
        <label htmlFor="e">Email</label>
        <input id="e" type="email" value={form.email} onChange={set('email')} required />
        <label htmlFor="p">Mật khẩu</label>
        <input id="p" type="password" value={form.password} onChange={set('password')} required />
        <label htmlFor="c">Nhập lại mật khẩu</label>
        <input id="c" type="password" value={form.confirm} onChange={set('confirm')} required />
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={loading}>
          {loading ? 'Đang tạo...' : 'Đăng ký'}
        </button>
        <p className="muted center">Đã có tài khoản? <Link to="/dang-nhap" state={loc.state}>Đăng nhập</Link></p>
      </form>
    </div>
  );
}
