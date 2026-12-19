import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, normName } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { VERIFY_PLAN } from '../data/mock';
import { dateStr, vnd } from '../services/format';
import PaymentBox from '../components/PaymentBox';
import VerifiedBadge from '../components/VerifiedBadge';

const BANKS = ['Vietcombank', 'VietinBank', 'BIDV', 'Agribank', 'MB Bank', 'Techcombank', 'ACB', 'VPBank', 'TPBank', 'Sacombank', 'VIB', 'Khác'];

export default function Verify() {
  const { user } = useAuth();
  const toast = useToast();
  const [pending, setPending] = useState(undefined);
  const [step, setStep] = useState('form');
  const [code] = useState(() => api.newOrderCode());
  const [form, setForm] = useState({
    fullName: '', phone: user.phone || '', bankName: '', bankAccount: '', facebook: user.facebook || '', note: '', agree: false,
  });
  const [otp, setOtp] = useState({ sent: false, demo: '', input: '', ok: false, busy: false });
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const load = () =>
    api.myOrders().then((o) => setPending(o.find((x) => x.type === 'verify' && x.status === 'pending') || null));
  useEffect(() => { load(); }, []);

  const sendOtp = async () => {
    setOtp((o) => ({ ...o, busy: true }));
    try {
      const r = await api.sendOtp(form.phone);
      setOtp({ sent: true, demo: r.demoCode, input: '', ok: false, busy: false });
      toast('Đã gửi mã OTP');
    } catch (err) {
      setOtp((o) => ({ ...o, busy: false }));
      toast(err.message, 'error');
    }
  };

  const checkOtp = async () => {
    setOtp((o) => ({ ...o, busy: true }));
    try {
      await api.checkOtp(form.phone, otp.input);
      setOtp((o) => ({ ...o, ok: true, busy: false }));
      toast('Đã xác thực số điện thoại');
    } catch (err) {
      setOtp((o) => ({ ...o, busy: false }));
      toast(err.message, 'error');
    }
  };

  const next = (e) => {
    e.preventDefault();
    if (normName(form.fullName).split(' ').length < 2) return toast('Nhập đầy đủ họ và tên theo CCCD.', 'error');
    if (!otp.ok) return toast('Hãy xác thực số điện thoại bằng mã OTP.', 'error');
    if (!form.bankName || form.bankAccount.replace(/\D/g, '').length < 6) return toast('Nhập ngân hàng và số tài khoản.', 'error');
    if (!form.agree) return toast('Bạn cần đồng ý với điều kiện xác minh.', 'error');
    setStep('pay');
  };

  const submit = async () => {
    setLoading(true);
    try {
      await api.createOrder({ type: 'verify', code, info: form });
      toast('Đã gửi yêu cầu xác minh.');
      await load();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (pending === undefined) return <div className="loading">Đang tải...</div>;

  return (
    <div className="two-col wide-left">
      <div className="panel">
        <div className="panel-title"><VerifiedBadge label /> &nbsp;Xác minh danh tính người bán</div>

        {user.verified && (
          <div className="ok-box">
            ✅ Đã xác minh đến <b>{dateStr(user.verifiedUntil)}</b>. Có thể gia hạn sớm, thời gian được cộng dồn.
          </div>
        )}

        {pending ? (
          <div className="ok-box pending">
            ⏳ Yêu cầu <b>{pending.code}</b> ({vnd(pending.amount)}) đang chờ admin đối chiếu sao kê.
            <div className="muted small mt-sm">
              Admin sẽ kiểm tra khoản chuyển {vnd(pending.amount)} nội dung <b>{pending.code}</b> từ tài khoản{' '}
              {pending.info?.bankName} đứng tên <b>{pending.info?.fullName?.toUpperCase()}</b>.
            </div>
          </div>
        ) : step === 'form' ? (
          <form className="form" onSubmit={next}>
            <label htmlFor="fn">Họ và tên (đúng như trên CCCD và tài khoản ngân hàng) *</label>
            <input id="fn" value={form.fullName} onChange={set('fullName')} placeholder="VD: Nguyễn Văn A" required />

            <label htmlFor="ph">Số điện thoại *</label>
            <div className="input-row">
              <input id="ph" value={form.phone} disabled={otp.ok}
                onChange={(e) => { set('phone')(e); setOtp({ sent: false, demo: '', input: '', ok: false, busy: false }); }}
                placeholder="0xxxxxxxxx" required />
              {otp.ok ? <span className="otp-ok">✔ Đã xác thực</span> : (
                <button type="button" className="btn btn-ghost" onClick={sendOtp} disabled={otp.busy}>
                  {otp.sent ? 'Gửi lại' : 'Gửi mã'}
                </button>
              )}
            </div>
            {otp.sent && !otp.ok && (
              <>
                <div className="input-row">
                  <input value={otp.input} onChange={(e) => setOtp({ ...otp, input: e.target.value })}
                    placeholder="Nhập mã 6 số" inputMode="numeric" maxLength={6} />
                  <button type="button" className="btn btn-primary" onClick={checkOtp} disabled={otp.busy || otp.input.length !== 6}>Xác nhận</button>
                </div>
                <p className="demo-note">Bản demo chưa gửi SMS thật — mã của bạn: <b>{otp.demo}</b></p>
              </>
            )}

            <div className="form-row">
              <div>
                <label htmlFor="bk">Ngân hàng bạn sẽ chuyển phí *</label>
                <select id="bk" value={form.bankName} onChange={set('bankName')} required>
                  <option value="">-- Chọn ngân hàng --</option>
                  {BANKS.map((b) => <option key={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="ba">Số tài khoản *</label>
                <input id="ba" value={form.bankAccount} onChange={set('bankAccount')} inputMode="numeric" required />
              </div>
            </div>
            <label htmlFor="fb">Link Facebook</label>
            <input id="fb" type="url" value={form.facebook} onChange={set('facebook')} placeholder="https://facebook.com/..." />
            <label htmlFor="nt">Ghi chú cho admin</label>
            <textarea id="nt" rows={2} value={form.note} onChange={set('note')} maxLength={500} />

            <div className="terms">
              <b>Điều kiện xác minh</b>
              <ul className="notes mt-sm">{VERIFY_PLAN.terms.map((t) => <li key={t}>{t}</li>)}</ul>
              <label className="check mt-sm">
                <input type="checkbox" checked={form.agree} onChange={set('agree')} /> Tôi đã đọc và đồng ý
              </label>
            </div>
            <button className="btn btn-primary btn-lg btn-block">Tiếp tục — {vnd(VERIFY_PLAN.price)}</button>
          </form>
        ) : (
          <>
            <div className="alert warn">
              ⚠️ Chuyển từ tài khoản <b>{form.bankName} {form.bankAccount}</b> đứng tên{' '}
              <b>{form.fullName.toUpperCase()}</b>. Chuyển từ tài khoản người khác sẽ bị <b>từ chối</b>.
            </div>
            <PaymentBox amount={VERIFY_PLAN.price} code={code} />
            <div className="row-gap">
              <button className="btn btn-primary" onClick={submit} disabled={loading}>
                {loading ? 'Đang gửi...' : 'Tôi đã chuyển khoản'}
              </button>
              <button className="btn btn-ghost" onClick={() => setStep('form')} disabled={loading}>← Sửa thông tin</button>
            </div>
          </>
        )}
      </div>

      <div className="stack">
        <div className="panel">
          <div className="panel-title">Quyền lợi</div>
          <ul className="perks">{VERIFY_PLAN.perks.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="muted small">Phí {vnd(VERIFY_PLAN.price)} / {VERIFY_PLAN.days} ngày. <Link to="/bang-gia">Xem bảng giá</Link></p>
        </div>
        <div className="panel">
          <div className="panel-title">Vì sao phải chuyển từ tài khoản chính chủ?</div>
          <p className="muted small">
            Tên chủ tài khoản ngân hàng là thứ khó làm giả nhất. Đối chiếu tên này với họ tên bạn khai báo giúp người mua
            biết bạn là người thật và có thể truy vết — đó là ý nghĩa của huy hiệu ✔.
          </p>
        </div>
      </div>
    </div>
  );
}
