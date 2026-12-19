import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { compressImage } from '../services/image';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CLASSES, SERVERS } from '../data/mock';
import { vnd } from '../services/format';

const MAX_IMAGES = 6;
const EMPTY = {
  title: '', server: '', cls: '', level: '', price: '', negotiable: false,
  gear: '', pet: '', desc: '', images: [], contact: { zalo: '', phone: '', facebook: '' },
};

export default function PostListing() {
  const { id } = useParams();
  const editing = !!id;
  const { user } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const fileRef = useRef();
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!editing) {
      setForm({ ...EMPTY, contact: { zalo: user.zalo || '', phone: user.phone || '', facebook: user.facebook || '' } });
      return;
    }
    api.getListing(id).then((it) => {
      if (!it) return setError('Tin không tồn tại.');
      if (it.seller !== user.username && !user.isAdmin) return setError('Bạn không có quyền sửa tin này.');
      setForm({ ...it, level: String(it.level), price: String(it.price) });
    });
  }, [id, editing, user]);

  if (error && !form) return <div className="empty">{error} <Link to="/tin-cua-toi">Về tin của tôi</Link></div>;
  if (!form) return <div className="loading">Đang tải...</div>;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const setContact = (k) => (e) => setForm({ ...form, contact: { ...form.contact, [k]: e.target.value } });

  const addImages = async (files) => {
    const room = MAX_IMAGES - form.images.length;
    if (room <= 0) return toast(`Tối đa ${MAX_IMAGES} ảnh.`, 'error');
    setUploading(true);
    try {
      const imgs = await Promise.all([...files].slice(0, room).map((f) => compressImage(f)));
      setForm((f) => ({ ...f, images: [...f.images, ...imgs] }));
      if (files.length > room) toast(`Chỉ thêm được ${room} ảnh (tối đa ${MAX_IMAGES}).`, 'error');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setUploading(false);
      fileRef.current.value = '';
    }
  };

  const removeImage = (i) => setForm({ ...form, images: form.images.filter((_, j) => j !== i) });
  const makeCover = (i) =>
    setForm({ ...form, images: [form.images[i], ...form.images.filter((_, j) => j !== i)] });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const saved = editing ? await api.updateListing(id, form) : await api.createListing(form);
      toast(editing ? 'Đã cập nhật tin' : 'Đăng tin thành công!');
      nav(`/nick/${saved.id}`);
    } catch (err) {
      setError(err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="post-form" onSubmit={submit}>
      <div className="section-head"><h2>{editing ? `✏️ Sửa tin #${id}` : '📝 Đăng tin bán nick'}</h2></div>
      {error && <div className="alert">{error}</div>}

      <div className="two-col wide-left">
        <div className="stack">
          <div className="panel form">
            <div className="panel-title">Thông tin nick</div>
            <label htmlFor="title">Tiêu đề *</label>
            <input id="title" value={form.title} onChange={set('title')} maxLength={100}
              placeholder="VD: Pháp Sư Lv95 đồ +12, full thú cưỡi" required />

            <div className="form-row">
              <div>
                <label htmlFor="server">Server *</label>
                <select id="server" value={form.server} onChange={set('server')} required>
                  <option value="">-- Chọn server --</option>
                  {SERVERS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="cls">Phái *</label>
                <select id="cls" value={form.cls} onChange={set('cls')} required>
                  <option value="">-- Chọn phái --</option>
                  {CLASSES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div>
                <label htmlFor="level">Level *</label>
                <input id="level" type="number" min={1} max={999} value={form.level} onChange={set('level')} required />
              </div>
              <div>
                <label htmlFor="price">Giá bán (đ) *</label>
                <input id="price" type="number" min={10000} step={1000} value={form.price} onChange={set('price')} required />
                {Number(form.price) > 0 && <small className="gold">{vnd(form.price)}</small>}
              </div>
            </div>
            <label className="check">
              <input type="checkbox" checked={form.negotiable} onChange={set('negotiable')} /> Có thể thương lượng giá
            </label>

            <div className="form-row">
              <div>
                <label htmlFor="gear">Trang bị</label>
                <input id="gear" value={form.gear} onChange={set('gear')} placeholder="VD: Full đồ +12" />
              </div>
              <div>
                <label htmlFor="pet">Thú cưỡi / pet</label>
                <input id="pet" value={form.pet} onChange={set('pet')} placeholder="VD: Rồng lửa" />
              </div>
            </div>

            <label htmlFor="desc">Mô tả chi tiết</label>
            <textarea id="desc" rows={6} value={form.desc} onChange={set('desc')} maxLength={3000}
              placeholder="Mô tả đồ, skill, lượng, tình trạng thông tin acc, cách giao dịch..." />
          </div>

          <div className="panel">
            <div className="panel-title">Ảnh acc ({form.images.length}/{MAX_IMAGES})</div>
            <div className="upload-grid">
              {form.images.map((src, i) => (
                <div key={i} className="upload-item">
                  <img src={src} alt={`Ảnh ${i + 1}`} />
                  {i === 0 ? <span className="cover">Ảnh bìa</span> :
                    <button type="button" className="cover-btn" onClick={() => makeCover(i)}>Đặt làm bìa</button>}
                  <button type="button" className="remove" onClick={() => removeImage(i)} aria-label="Xóa ảnh">✕</button>
                </div>
              ))}
              {form.images.length < MAX_IMAGES && (
                <button type="button" className="upload-add" onClick={() => fileRef.current.click()} disabled={uploading}>
                  {uploading ? 'Đang xử lý...' : '＋ Thêm ảnh'}
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => addImages(e.target.files)} />
            <p className="muted small">Ảnh chụp màn hình nhân vật, túi đồ, thú cưỡi... Ảnh được tự động thu nhỏ.</p>
          </div>
        </div>

        <div className="stack sticky">
          <div className="panel form">
            <div className="panel-title">Liên hệ người bán</div>
            <p className="muted small">Cần ít nhất 1 cách liên hệ. Thông tin này hiển thị công khai trên tin.</p>
            <label htmlFor="zalo">Zalo</label>
            <input id="zalo" value={form.contact.zalo} onChange={setContact('zalo')} placeholder="Số Zalo" />
            <label htmlFor="phone">Số điện thoại</label>
            <input id="phone" value={form.contact.phone} onChange={setContact('phone')} placeholder="09xxxxxxxx" />
            <label htmlFor="fb">Link Facebook</label>
            <input id="fb" type="url" value={form.contact.facebook} onChange={setContact('facebook')} placeholder="https://facebook.com/..." />
          </div>
          <div className="panel">
            <button className="btn btn-primary btn-lg btn-block" disabled={saving || uploading}>
              {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Đăng tin'}
            </button>
            <p className="muted small mt-sm">
              Bằng việc đăng tin, bạn cam kết thông tin là đúng sự thật. Tin lừa đảo sẽ bị xóa và khóa tài khoản.
            </p>
          </div>
        </div>
      </div>
    </form>
  );
}
