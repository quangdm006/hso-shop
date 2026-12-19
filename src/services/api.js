// Gọi backend thật (/api, xem thư mục backend/). Giữ nguyên tên hàm & dạng dữ liệu
// như bản giả lập trước đây để các component không phải sửa.

/** Chuẩn hóa để so khớp tên: bỏ dấu, viết hoa, gộp khoảng trắng. (Server cũng kiểm tra lại.) */
export const normName = (s = '') =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'D').toUpperCase().replace(/\s+/g, ' ').trim();

export const isVip = (item) => (item.vipUntil || 0) > Date.now();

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

let metaPromise;

export const api = {
  meta() {
    metaPromise ??= req('GET', '/meta').catch((e) => {
      metaPromise = null;
      throw e;
    });
    return metaPromise;
  },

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
  listListings({ q, server, cls, range, sort, seller, includeSold = true, verifiedOnly, vipOnly } = {}) {
    return req('GET', `/listings${qs({
      q, server, cls, range: range === 'all' ? '' : range, sort, seller,
      includeSold: includeSold ? '' : 'false', verifiedOnly: verifiedOnly ? 'true' : '', vipOnly: vipOnly ? 'true' : '',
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

  // ---------- Xác minh danh tính ----------
  sendOtp(phone) {
    return req('POST', '/otp/send', { phone });
  },
  checkOtp(phone, code) {
    return req('POST', '/otp/check', { phone, code });
  },

  // ---------- Dịch vụ trả phí ----------
  newOrderCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const rnd = crypto.getRandomValues(new Uint8Array(6));
    return 'HSO' + [...rnd].map((b) => chars[b % chars.length]).join('');
  },
  createOrder({ type, packageId, listingId, code, info }) {
    return req('POST', '/orders', { type, packageId, listingId, code, info });
  },
  myOrders() {
    return req('GET', '/orders/mine');
  },

  // ---------- Admin ----------
  adminOrders() {
    return req('GET', '/admin/orders');
  },
  approveOrder(id, { payerName = '' } = {}) {
    return req('POST', `/admin/orders/${id}/approve`, { payerName });
  },
  rejectOrder(id, reason = '') {
    return req('POST', `/admin/orders/${id}/reject`, { reason });
  },
  removeVerification(username) {
    return req('POST', `/admin/users/${encodeURIComponent(username)}/unverify`);
  },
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
