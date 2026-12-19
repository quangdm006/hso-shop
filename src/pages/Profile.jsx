import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dateStr, timeStr, vnd } from '../services/format';
import VerifiedBadge from '../components/VerifiedBadge';

const STATUS = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Từ chối' };

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ zalo: user.zalo || '', phone: user.phone || '', facebook: user.facebook || '' });
  const [saving, setSaving] = useState(false);
  const [orders, setOrders] = useState([]);
  useEffect(() => { api.myOrders().then(setOrders); }, []);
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
        <h2>👤 {user.username} <VerifiedBadge show={user.verified} label /></h2>
        <div className={user.verified ? 'ok-box' : 'upsell'}>
          {user.verified
            ? <>Đã xác minh đến <b>{dateStr(user.verifiedUntil)}</b>. <Link to="/xac-minh">Gia hạn</Link></>
            : <>Chưa xác minh. <Link to="/xac-minh">Xác minh người bán →</Link></>}
        </div>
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

      <div className="panel">
        <div className="panel-title">💳 Đơn dịch vụ của tôi</div>
        {orders.length === 0 ? (
          <p className="muted">Chưa có đơn nào. <Link to="/bang-gia">Xem bảng giá</Link></p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Mã CK</th><th>Dịch vụ</th><th>Số tiền</th><th>Thời gian</th><th>Trạng thái</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td><b>{o.code}</b></td>
                    <td>{o.title}{o.reason && <div className="muted small">Lý do: {o.reason}</div>}</td>
                    <td className="gold">{vnd(o.amount)}</td>
                    <td className="small">{timeStr(o.createdAt)}</td>
                    <td><span className={`status st-${o.status}`}>{STATUS[o.status]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
