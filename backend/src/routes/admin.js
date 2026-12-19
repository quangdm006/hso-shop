import path from 'node:path';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAdmin } from '../auth.js';
import { LISTING_INCLUDE, listing as serListing } from '../serialize.js';
import { FILE_NAME_RE, PRIVATE_DIR } from '../uploads.js';
import { HttpError, intParam, normDigits } from '../util.js';

const r = Router();
r.use('/admin', requireAdmin);

// Ảnh bằng chứng lừa đảo: chỉ admin xem được
r.get('/admin/evidence/:name', (req, res) => {
  if (!FILE_NAME_RE.test(req.params.name)) throw new HttpError(404, 'Không tìm thấy.');
  res.set('Cache-Control', 'private, max-age=3600');
  res.sendFile(path.join(PRIVATE_DIR, req.params.name));
});

// ---------- Báo cáo & lừa đảo ----------
r.get('/admin/reports', async (_req, res) => {
  const rows = await prisma.listing.findMany({
    where: { reports: { some: {} } },
    include: { ...LISTING_INCLUDE, reports: { include: { reporter: { select: { username: true } } }, orderBy: { createdAt: 'asc' } } },
  });
  const items = rows.map((l) => serListing(l, { reports: 'full' }));
  items.sort((a, b) => b.fraudReports - a.fraudReports || b.reports.length - a.reports.length);
  res.json(items);
});

/** Bác bỏ báo cáo: xóa báo cáo và mở lại tin. */
r.post('/admin/listings/:id/dismiss-reports', async (req, res) => {
  const id = intParam(req.params.id);
  await prisma.$transaction([
    prisma.report.deleteMany({ where: { listingId: id } }),
    prisma.listing.update({ where: { id }, data: { holdSince: null, holdBy: null } }),
  ]);
  res.json({ ok: true });
});

/**
 * Xác nhận lừa đảo: khóa tài khoản, ẩn mọi tin của người bán,
 * đưa username + SĐT/Zalo trên tin + SĐT/Zalo trong hồ sơ vào danh sách đen.
 */
r.post('/admin/listings/:id/confirm-fraud', async (req, res) => {
  const id = intParam(req.params.id);
  const note = z.string().trim().max(300).default('').parse(req.body?.note);
  const l = await prisma.listing.findUnique({ where: { id } });
  if (!l) throw new HttpError(404, 'Tin không tồn tại.');
  const s = await prisma.user.findUnique({ where: { id: l.sellerId }, include: { listings: true } });
  const reason = note || `Lừa đảo (tin #${l.id})`;
  const now = new Date();

  const phones = new Set();
  for (const it of s.listings) [it.contactPhone, it.contactZalo].map(normDigits).filter(Boolean).forEach((p) => phones.add(p));
  [s.phone, s.zalo].map(normDigits).filter(Boolean).forEach((p) => phones.add(p));
  const entries = [
    { type: 'username', value: s.username.toLowerCase(), label: s.username },
    ...[...phones].map((p) => ({ type: 'phone', value: p, label: p })),
  ].map((e) => ({ ...e, note: reason }));

  await prisma.$transaction([
    prisma.user.update({ where: { id: s.id }, data: { banned: true, bannedAt: now, banReason: reason } }),
    prisma.listing.updateMany({ where: { sellerId: s.id, holdSince: null }, data: { holdSince: now, holdBy: 'admin' } }),
    prisma.blacklist.createMany({ data: entries, skipDuplicates: true }),
  ]);
  res.json({ ok: true });
});

// ---------- Danh sách đen ----------
r.get('/admin/blacklist', async (_req, res) => {
  const rows = await prisma.blacklist.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(rows.map((e) => ({ id: e.id, type: e.type, value: e.value, label: e.label, note: e.note, time: e.createdAt.getTime() })));
});

/** Gỡ 1 mục. Gỡ mục username thì mở khóa tài khoản. */
r.delete('/admin/blacklist/:id', async (req, res) => {
  const id = intParam(req.params.id);
  const e = await prisma.blacklist.findUnique({ where: { id } });
  if (!e) throw new HttpError(404, 'Không tìm thấy.');
  await prisma.$transaction([
    prisma.blacklist.delete({ where: { id } }),
    ...(e.type === 'username'
      ? [prisma.user.updateMany({ where: { username: { equals: e.value, mode: 'insensitive' } }, data: { banned: false, banReason: null } })]
      : []),
  ]);
  res.status(204).end();
});

export default r;
