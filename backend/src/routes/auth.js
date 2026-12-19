import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireUser, selfUser, signIn, signOut } from '../auth.js';
import { assertNotBlacklisted } from '../blacklist.js';
import { HttpError, ms } from '../util.js';
import { isVerified } from '../auth.js';

const r = Router();
const authLimit = rateLimit({ windowMs: 15 * 60_000, limit: 20, message: { error: 'Thử quá nhiều lần, vui lòng đợi 15 phút.' } });

const Register = z.object({
  username: z.string().regex(/^[a-zA-Z0-9_]{4,20}$/, 'Tên đăng nhập 4-20 ký tự, chỉ gồm chữ, số, gạch dưới.'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự.').max(100),
  email: z.string().email('Email không hợp lệ.').max(200),
});

r.post('/auth/register', authLimit, async (req, res) => {
  const d = Register.parse(req.body);
  await assertNotBlacklisted({ usernames: [d.username] });
  const exists = await prisma.user.findFirst({ where: { username: { equals: d.username, mode: 'insensitive' } } });
  if (exists) throw new HttpError(409, 'Tên đăng nhập đã tồn tại.');
  const user = await prisma.user.create({
    data: { username: d.username, email: d.email, passwordHash: await bcrypt.hash(d.password, 10) },
  });
  signIn(res, user);
  res.status(201).json({ user: selfUser(user) });
});

r.post('/auth/login', authLimit, async (req, res) => {
  const { username, password } = z.object({ username: z.string(), password: z.string() }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    throw new HttpError(401, 'Sai tên đăng nhập hoặc mật khẩu.');
  if (user.banned) throw new HttpError(403, `Tài khoản đã bị khóa: ${user.banReason || 'vi phạm quy định'}.`);
  signIn(res, user);
  res.json({ user: selfUser(user) });
});

r.post('/auth/logout', (_req, res) => {
  signOut(res);
  res.status(204).end();
});

r.get('/auth/me', (req, res) => {
  res.json({ user: req.user && !req.user.banned ? selfUser(req.user) : null });
});

const Profile = z.object({
  zalo: z.string().max(20).default(''),
  phone: z.string().max(20).default(''),
  facebook: z.union([z.literal(''), z.string().url('Link Facebook không hợp lệ.').max(300)]).default(''),
});

r.put('/me/profile', requireUser, async (req, res) => {
  const d = Profile.parse(req.body);
  await assertNotBlacklisted({ phones: [d.zalo, d.phone] });
  const user = await prisma.user.update({ where: { id: req.user.id }, data: d });
  res.json({ user: selfUser(user) });
});

r.get('/sellers/:username', async (req, res) => {
  const u = await prisma.user.findUnique({
    where: { username: req.params.username },
    include: { _count: { select: { listings: true } } },
  });
  if (!u) throw new HttpError(404, 'Không tìm thấy người bán.');
  const sold = await prisma.listing.count({ where: { sellerId: u.id, status: 'sold' } });
  res.json({
    username: u.username,
    createdAt: ms(u.createdAt),
    total: u._count.listings,
    sold,
    verified: isVerified(u),
    verifiedSince: ms(u.verifiedAt),
    banned: u.banned,
  });
});

export default r;
