// Gọi backend thật (/api, xem thư mục backend/). Giữ nguyên tên hàm & dạng dữ liệu
// như bản giả lập trước đây để các component không phải sửa.

async function req(method, url, body) {
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api${url}`, {
      method,
      credentials: 'same-origin',
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new Error('Không kết nối được máy chủ. Kiểm tra mạng và thử lại.');
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Lỗi máy chủ (${res.status}).`);
  return data;
}

const qs = (params) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '' && v !== null) p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

/** Ảnh mới chọn đang ở dạng data: URL (đã nén trên trình duyệt) -> upload, thay bằng URL trên server. */
async function uploadImages(list = [], kind = 'listing') {
  const pending = list.filter((s) => s.startsWith('data:'));
  if (pending.length === 0) return list;
  const form = new FormData();
  for (const [i, src] of pending.entries()) form.append('files', await (await fetch(src)).blob(), `img${i}.jpg`);
  const { urls } = await req('POST', `/uploads?kind=${kind}`, form);
  let j = 0;
  return list.map((s) => (s.startsWith('data:') ? urls[j++] : s));
}

export const api = {
  // ---------- Tài khoản ----------
  async me() {
    try {
      return (await req('GET', '/auth/me')).user;
    } catch {
      return null;
    }
  },
  async register(data) {
    return (await req('POST', '/auth/register', data)).user;
  },
  async login(data) {
    return (await req('POST', '/auth/login', data)).user;
  },
  async logout() {
    await req('POST', '/auth/logout');
  },
  async updateProfile(data) {
    return (await req('PUT', '/me/profile', data)).user;
  },
  async getSeller(username) {
    try {
      return await req('GET', `/sellers/${encodeURIComponent(username)}`);
    } catch {
      return null;
    }
  },

  // ---------- Tin đăng ----------
  listListings({ q, server, cls, range, sort, seller, includeSold = true } = {}) {
    return req('GET', `/listings${qs({
      q, server, cls, range: range === 'all' ? '' : range, sort, seller,
      includeSold: includeSold ? '' : 'false',
    })}`);
  },
  async getListing(id, { countView = false } = {}) {
    try {
      return await req('GET', `/listings/${id}${countView ? '?view=1' : ''}`);
    } catch {
      return null;
    }
  },
  async createListing(data) {
    return req('POST', '/listings', { ...data, images: await uploadImages(data.images) });
  },
  async updateListing(id, data) {
    return req('PUT', `/listings/${id}`, { ...data, images: await uploadImages(data.images) });
  },
  setStatus(id, status) {
    return req('PATCH', `/listings/${id}/status`, { status });
  },
  deleteListing(id) {
    return req('DELETE', `/listings/${id}`);
  },
  async reportListing(id, { reason, note = '', evidence = [], amountLost = '' }) {
    const urls = evidence.length ? await uploadImages(evidence, 'evidence') : [];
    return req('POST', `/listings/${id}/reports`, { reason, note, evidence: urls, amountLost: Number(amountLost) || 0 });
  },

  // ---------- Admin ----------
  reportedListings() {
    return req('GET', '/admin/reports');
  },
  dismissReports(id) {
    return req('POST', `/admin/listings/${id}/dismiss-reports`);
  },
  confirmFraud(id, note = '') {
    return req('POST', `/admin/listings/${id}/confirm-fraud`, { note });
  },
  getBlacklist() {
    return req('GET', '/admin/blacklist');
  },
  removeBlacklist(id) {
    return req('DELETE', `/admin/blacklist/${id}`);
  },
};
