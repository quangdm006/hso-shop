import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { prisma } from './db.js';
import { HttpError, ms } from './util.js';

const COOKIE = 'hso_token';
const MAX_AGE = 30 * 86_400_000;

export function signIn(res, user) {
  const token = jwt.sign({ uid: user.id }, config.jwtSecret, { expiresIn: '30d' });
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: config.cookieSecure, maxAge: MAX_AGE, path: '/' });
}

export function signOut(res) {
  res.clearCookie(COOKIE, { path: '/' });
}

/** Gắn req.user nếu cookie hợp lệ (không bắt buộc đăng nhập). */
export async function loadUser(req, _res, next) {
  const token = req.cookies?.[COOKIE];
  if (token) {
    try {
      const { uid } = jwt.verify(token, config.jwtSecret);
      req.user = await prisma.user.findUnique({ where: { id: uid } });
    } catch {
      req.user = null;
    }
  }
  next();
}

export function requireUser(req, _res, next) {
  if (!req.user) throw new HttpError(401, 'Bạn cần đăng nhập để thực hiện thao tác này.');
  if (req.user.banned) throw new HttpError(403, 'Tài khoản của bạn đã bị khóa do vi phạm.');
  next();
}

export function requireAdmin(req, res, next) {
  requireUser(req, res, () => {});
  if (!isAdmin(req.user)) throw new HttpError(403, 'Chỉ admin mới thực hiện được thao tác này.');
  next();
}

export const isAdmin = (u) => u?.role === 'admin';
export const isVerified = (u) => !!u && !u.banned && !!u.verifiedUntil && u.verifiedUntil > new Date();

/** Dữ liệu user trả về cho CHÍNH người đó (không có passwordHash / verifiedInfo). */
export function selfUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    zalo: u.zalo,
    phone: u.phone,
    facebook: u.facebook,
    createdAt: ms(u.createdAt),
    verifiedUntil: ms(u.verifiedUntil),
    verified: isVerified(u),
    isAdmin: isAdmin(u),
  };
}
