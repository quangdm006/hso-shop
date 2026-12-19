// Lấy tin tức từ diễn đàn chính thức Hiệp Sĩ Online qua proxy /api/hso-news
// (nginx khi chạy Docker, Vite khi dev). Trang diễn đàn là HTML nên phải tự đọc danh sách bài.

export const FORUM_BASE = 'http://forum.knightageonline.com/app/';
export const FORUM_HOME = `${FORUM_BASE}index.php?for=forum&do=setting&uid=3&p=0&sz=15`;

const LS_CACHE = 'hso_news_cache';
const LS_SEEN = 'hso_news_seen';

function parse(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  // Bài ghim của ban quản trị nằm trong .box_botsss; bài của người chơi là .box_botss (bỏ qua)
  const links = doc.querySelectorAll('.box_list_chuyenmuc .box_botsss .topic_name a[href*="uid="]');
  const items = [];
  const seen = new Set();
  links.forEach((a) => {
    const href = a.getAttribute('href') || '';
    const id = Number(href.match(/uid=(\d+)/)?.[1]);
    const title = (a.getAttribute('title') || a.textContent || '').replace(/\s+/g, ' ').trim();
    if (!id || !title || seen.has(id)) return;
    seen.add(id);
    const color = (a.querySelector('font')?.getAttribute('color') || '').toLowerCase();
    items.push({
      id,
      title,
      url: new URL(href, FORUM_BASE).href,
      important: color === 'red',
    });
  });
  // uid càng lớn là bài càng mới
  return items.sort((a, b) => b.id - a.id);
}

/** Đánh dấu bài "Mới" = bài chưa thấy ở lần xem trước. Lần đầu xem thì không đánh dấu gì. */
function markNew(items) {
  const raw = localStorage.getItem(LS_SEEN);
  const prev = raw ? new Set(JSON.parse(raw)) : null;
  const out = items.map((it) => ({ ...it, isNew: !!prev && !prev.has(it.id) }));
  const keep = new Set([...(prev || []), ...items.map((i) => i.id)]);
  localStorage.setItem(LS_SEEN, JSON.stringify([...keep].slice(-200)));
  return out;
}

/** Tin đã lưu lần trước (hiện ngay trong lúc chờ diễn đàn, vì diễn đàn phản hồi chậm). */
export function readCachedNews() {
  const cached = JSON.parse(localStorage.getItem(LS_CACHE) || 'null');
  return cached ? { ...cached, items: cached.items.map((i) => ({ ...i, isNew: false })), stale: false } : null;
}

/**
 * Trả về { items, updatedAt, stale }.
 * stale = true khi không tải được diễn đàn và đang dùng bản lưu lần trước.
 */
export async function fetchForumNews() {
  try {
    const res = await fetch('/api/hso-news', {
      headers: { Accept: 'text/html' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items = parse(await res.text());
    if (items.length === 0) throw new Error('Không đọc được danh sách bài (diễn đàn đổi giao diện?)');
    const data = { items, updatedAt: Date.now() };
    localStorage.setItem(LS_CACHE, JSON.stringify(data));
    return { ...data, items: markNew(items), stale: false };
  } catch (err) {
    const cached = readCachedNews();
    if (cached) return { ...cached, stale: true };
    throw err.name === 'TimeoutError' ? new Error('Diễn đàn phản hồi quá lâu.') : err;
  }
}
