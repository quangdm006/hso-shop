export const vnd = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;
export const num = (n) => Number(n || 0).toLocaleString('vi-VN');
export const timeStr = (ts) => new Date(ts).toLocaleString('vi-VN');
export const dateStr = (ts) => new Date(ts).toLocaleDateString('vi-VN');

export function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'vừa xong';
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} ngày trước`;
  return dateStr(ts);
}
