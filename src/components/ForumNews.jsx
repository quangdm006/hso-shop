import { useEffect, useState } from 'react';
import { fetchForumNews, readCachedNews, FORUM_HOME } from '../services/news';
import { timeAgo } from '../services/format';

const REFRESH_MS = 10 * 60 * 1000; // tự kiểm tra bài mới mỗi 10 phút khi đang mở trang

export default function ForumNews({ limit = 8 }) {
  const [data, setData] = useState(readCachedNews);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchForumNews()
        .then((d) => alive && (setData(d), setError('')))
        .catch((e) => alive && setError(e.message));
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  return (
    <div className="panel">
      <div className="panel-title news-head">
        <span>📰 Tin tức từ diễn đàn Hiệp Sĩ</span>
        {data && <small className="muted">Cập nhật {timeAgo(data.updatedAt)}</small>}
      </div>

      {!data && !error && <div className="muted">Đang tải tin tức...</div>}
      {!data && error && (
        <div className="muted">
          Chưa tải được tin tức. <a href={FORUM_HOME} target="_blank" rel="noreferrer">Xem trên diễn đàn →</a>
        </div>
      )}

      {data && (
        <>
          {data.stale && <p className="muted small">⚠️ Không kết nối được diễn đàn, đang hiện tin đã lưu.</p>}
          <ul className="news-list">
            {data.items.slice(0, limit).map((n) => (
              <li key={n.id}>
                {n.isNew && <span className="tag tag-new">Mới</span>}
                <a href={n.url} target="_blank" rel="noreferrer" className={`news-title ${n.important ? 'red' : ''}`}>
                  {n.title}
                </a>
              </li>
            ))}
          </ul>
          <a href={FORUM_HOME} target="_blank" rel="noreferrer" className="small">Xem tất cả trên diễn đàn →</a>
        </>
      )}
    </div>
  );
}
