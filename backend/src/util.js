export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const bad = (msg) => new HttpError(400, msg);

/** Chuẩn hóa để so khớp tên: bỏ dấu, viết hoa, gộp khoảng trắng ("Đoàn  Quang" -> "DOAN QUANG"). */
export const normName = (s = '') =>
  String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'D').toUpperCase().replace(/\s+/g, ' ').trim();

export const normDigits = (s = '') => String(s).replace(/\D/g, '');

export const ms = (d) => (d ? new Date(d).getTime() : null);

/** Ép kiểu id trên URL, sai thì 404. */
export function intParam(v) {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(404, 'Không tìm thấy.');
  return n;
}
