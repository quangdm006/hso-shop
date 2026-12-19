import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dateStr } from '../services/format';

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ zalo: user.zalo || '', phone: user.phone || '', facebook: user.facebook || '' });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      setUser(await api.updateProfile(form));
      toast('Đã lưu thông tin');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile">
      <form className="panel form" onSubmit={submit}>
        <h2>👤 {user.username}</h2>
        <p className="muted small">
          {user.email} · Tham gia {dateStr(user.createdAt)} · <Link to={`/nguoi-ban/${user.username}`}>Xem trang người bán</Link>
        </p>
        <div className="panel-title mt">Liên hệ mặc định</div>
        <p className="muted small">Tự điền sẵn khi bạn đăng tin mới.</p>
        <label htmlFor="zalo">Zalo</label>
        <input id="zalo" value={form.zalo} onChange={set('zalo')} />
        <label htmlFor="phone">Số điện thoại</label>
        <input id="phone" value={form.phone} onChange={set('phone')} />
        <label htmlFor="fb">Link Facebook</label>
        <input id="fb" type="url" value={form.facebook} onChange={set('facebook')} />
        <button className="btn btn-primary btn-block mt" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
      </form>
    </div>
  );
}
