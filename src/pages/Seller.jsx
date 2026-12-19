import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import ListingCard from '../components/ListingCard';
import { dateStr } from '../services/format';
import VerifiedBadge from '../components/VerifiedBadge';

export default function Seller() {
  const { username } = useParams();
  const [info, setInfo] = useState(undefined);
  const [list, setList] = useState([]);

  useEffect(() => {
    api.getSeller(username).then(setInfo);
    api.listListings({ seller: username }).then(setList);
  }, [username]);

  if (info === undefined) return <div className="loading">Đang tải...</div>;
  if (!info) return <div className="empty">Không tìm thấy người bán. <Link to="/nick">Về chợ nick</Link></div>;

  return (
    <>
      <div className="panel seller seller-head">
        <span className="avatar big">{username[0].toUpperCase()}</span>
        <div>
          <h2>{username} <VerifiedBadge show={info.verified} label explain /></h2>
          <div className="muted">
            Tham gia {dateStr(info.createdAt)} · {info.total} tin đăng · {info.sold} đã bán
          </div>
        </div>
      </div>
      {info.banned && <div className="alert">⛔ Tài khoản này đã bị khóa do lừa đảo. Không giao dịch với người này.</div>}
      <div className="section-head"><h2>Tin của {username}</h2></div>
      {list.length === 0 ? (
        <div className="empty">Người bán chưa có tin nào.</div>
      ) : (
        <div className="grid">{list.map((a) => <ListingCard key={a.id} item={a} />)}</div>
      )}
    </>
  );
}
