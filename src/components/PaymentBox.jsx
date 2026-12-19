import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { vnd } from '../services/format';

/** Thông tin chuyển khoản cho 1 đơn dịch vụ. */
export default function PaymentBox({ amount, code }) {
  const toast = useToast();
  const [bank, setBank] = useState(null);
  useEffect(() => {
    api.meta().then((m) => setBank(m.bank)).catch((e) => toast(e.message, 'error'));
  }, [toast]);
  const copy = (t) =>
    navigator.clipboard?.writeText(String(t)).then(() => toast('Đã sao chép'), () => toast('Không sao chép được', 'error'));
  if (!bank) return <div className="loading">Đang tải thông tin thanh toán...</div>;
  const rows = [
    ['Ngân hàng', bank.bank],
    ['Số tài khoản', bank.number, bank.number.replace(/\s/g, '')],
    ['Chủ tài khoản', bank.owner],
    ['Số tiền', vnd(amount), amount],
    ['Nội dung CK', code, code],
  ];
  return (
    <div className="pay-box">
      <div className="qr" aria-label="Mã QR chuyển khoản (minh họa)">QR</div>
      <table className="table kv">
        <tbody>
          {rows.map(([k, v, c]) => (
            <tr key={k}>
              <td>{k}</td>
              <td>
                <b className={k === 'Nội dung CK' || k === 'Số tiền' ? 'gold' : ''}>{v}</b>
                {c !== undefined && <button type="button" className="link-btn" onClick={() => copy(c)}>Sao chép</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        Ghi <b>đúng nội dung chuyển khoản</b> để admin đối soát. Gói được kích hoạt sau khi admin xác nhận đã nhận tiền.
      </p>
    </div>
  );
}
