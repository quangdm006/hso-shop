import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PROMO_PACKAGES } from '../data/mock';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { vnd } from '../services/format';
import PaymentBox from './PaymentBox';

export default function PromoteModal({ listing, onClose, onDone }) {
  const toast = useToast();
  const [pkgId, setPkgId] = useState('vip7');
  const [step, setStep] = useState('choose');
  const [code] = useState(() => api.newOrderCode());
  const [loading, setLoading] = useState(false);
  const pkg = PROMO_PACKAGES.find((p) => p.id === pkgId);

  const confirm = async () => {
    setLoading(true);
    try {
      await api.createOrder({ type: 'promo', packageId: pkgId, listingId: listing.id, code });
      toast('Đã gửi đơn, gói sẽ được kích hoạt khi admin xác nhận.');
      onDone?.();
      onClose();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-bg" onClick={() => !loading && onClose()}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <h3>🚀 Đẩy tin / VIP — tin #{listing.id}</h3>
        <p className="muted small clamp2">{listing.title}</p>

        {step === 'choose' ? (
          <>
            <div className="pkg-list">
              {PROMO_PACKAGES.map((p) => (
                <label key={p.id} className={`pkg-option ${pkgId === p.id ? 'active' : ''}`}>
                  <input type="radio" name="pkg" checked={pkgId === p.id} onChange={() => setPkgId(p.id)} />
                  <span className="pkg-icon">{p.icon}</span>
                  <span className="pkg-text">
                    <b>{p.name}</b> {p.best && <span className="tag tag-best">Tiết kiệm</span>}
                    <small className="muted">{p.desc}</small>
                  </span>
                  <b className="gold">{vnd(p.price)}</b>
                </label>
              ))}
            </div>
            <p className="small"><Link to="/bang-gia" onClick={onClose}>So sánh các gói →</Link></p>
            <div className="row-gap">
              <button className="btn btn-primary" onClick={() => setStep('pay')}>Tiếp tục — {vnd(pkg.price)}</button>
              <button className="btn btn-ghost" onClick={onClose}>Hủy</button>
            </div>
          </>
        ) : (
          <>
            <p>Gói: <b>{pkg.icon} {pkg.name}</b></p>
            <PaymentBox amount={pkg.price} code={code} />
            <div className="row-gap">
              <button className="btn btn-primary" onClick={confirm} disabled={loading}>
                {loading ? 'Đang gửi...' : 'Tôi đã chuyển khoản'}
              </button>
              <button className="btn btn-ghost" onClick={() => setStep('choose')} disabled={loading}>← Chọn gói khác</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
