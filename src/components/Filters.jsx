import { CLASSES, PRICE_RANGES, SERVERS } from '../data/mock';

export default function Filters({ value, onChange }) {
  const set = (k) => (e) =>
    onChange({ ...value, [k]: e.target.type === 'checkbox' ? !e.target.checked : e.target.value });
  return (
    <div className="panel filters">
      <input placeholder="Tìm theo mã tin / tiêu đề..." value={value.q} onChange={set('q')} />
      <select value={value.server} onChange={set('server')}>
        <option value="">Tất cả server</option>
        {SERVERS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <select value={value.cls} onChange={set('cls')}>
        <option value="">Tất cả phái</option>
        {CLASSES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <select value={value.range} onChange={set('range')}>
        {PRICE_RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
      </select>
      <select value={value.sort} onChange={set('sort')}>
        <option value="new">VIP & mới nhất</option>
        <option value="asc">Giá thấp → cao</option>
        <option value="desc">Giá cao → thấp</option>
        <option value="level">Level cao nhất</option>
        <option value="views">Xem nhiều nhất</option>
      </select>
      <div className="filter-checks">
        <label className="check">
          <input type="checkbox" checked={!value.includeSold} onChange={set('includeSold')} />
          Ẩn tin đã bán
        </label>
        <label className="check">
          <input type="checkbox" checked={value.verifiedOnly}
            onChange={(e) => onChange({ ...value, verifiedOnly: e.target.checked })} />
          <span className="verified">✔</span> Người bán đã xác minh
        </label>
      </div>
    </div>
  );
}
