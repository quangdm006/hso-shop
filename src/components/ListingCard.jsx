import { Link } from 'react-router-dom';
import { SERVERS } from '../data/mock';
import { timeAgo, vnd } from '../services/format';

const CLASS_ICON = { 'Chiến Binh': '🛡️', 'Sát Thủ': '🗡️', 'Pháp Sư': '🔮', 'Xạ Thủ': '🏹' };

export const serverName = (id) => SERVERS.find((s) => s.id === id)?.name.split(' - ')[0] || id;
export const serverFull = (id) => SERVERS.find((s) => s.id === id)?.name || id;

export function ListingThumb({ item, src }) {
  const img = src ?? item.images?.[0];
  return (
    <div className={`acc-thumb cls-${item.cls.replace(/\s/g, '')}`}>
      {img ? <img src={img} alt={item.title} /> : <span className="acc-thumb-icon">{CLASS_ICON[item.cls]}</span>}
      <span className="acc-thumb-lv">Lv {item.level}</span>
      {item.images?.length > 1 && <span className="img-count">🖼 {item.images.length}</span>}
      {item.status === 'sold' && <span className="sold-mask">ĐÃ BÁN</span>}
    </div>
  );
}

export default function ListingCard({ item }) {
  return (
    <Link to={`/nick/${item.id}`} className={`card acc-card ${item.status === 'sold' ? 'is-sold' : ''}`}>
      <ListingThumb item={item} />
      <div className="acc-body">
        <h3 className="clamp2">{item.title}</h3>
        <div className="acc-tags">
          <span>{serverName(item.server)}</span>
          <span>{item.cls}</span>
        </div>
        <div className="acc-price">
          <b>{vnd(item.price)}</b>
          {item.negotiable && <small className="muted">Thương lượng</small>}
        </div>
        <div className="acc-foot muted">
          <span>👤 {item.seller}</span>
          <span>{timeAgo(item.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}
