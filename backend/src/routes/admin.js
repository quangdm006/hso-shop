import path from 'node:path';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAdmin } from '../auth.js';
import { DAY, PROMO_PACKAGES, VERIFY_PLAN } from '../config.js';
import { LISTING_INCLUDE, listing as serListing, order as serOrder } from '../serialize.js';
import { FILE_NAME_RE, PRIVATE_DIR } from '../uploads.js';
import { HttpError, bad, intParam, normDigits, normName } from '../util.js';

const r = Router();
r.use('/admin', requireAdmin);

// Ảnh bằng chứng lừa đảo: chỉ admin xem được
r.get('/admin/evidence/:name', (req, res) => {
  if (!FILE_NAME_RE.test(req.params.name)) throw new HttpError(404, 'Không tìm thấy.');
  res.set('Cache-Control', 'private, max-age=3600');
  res.sendFile(path.join(PRIVATE_DIR, req.params.name));
});

// ---------- Đơn dịch vụ ----------
r.get('/admin/orders', async (_req, res) => {
  const rows = await prisma.order.findMany({ orderBy: { createdAt: 'desc' }, include: { user: true }, take: 500 });
  res.json(rows.map(serOrder));
});

/**
 * Duyệt đơn. Đơn xác minh: admin nhập TÊN CHỦ TÀI KHOẢN trên sao kê;
 * phải khớp họ tên khai báo (bỏ dấu, không phân biệt hoa thường) mới cấp huy hiệu.
 */
r.post('/admin/orders/:id/approve', async (req, res) => {
  const id = intParam(req.params.id);
  const payerName = z.string().trim().max(100).default('').parse(req.body?.payerName);
  const o = await prisma.order.findUnique({ where: { id } });
  if (!o || o.status !== 'pending') throw bad('Đơn không ở trạng thái chờ duyệt.');
  const now = new Date();
  const ops = [];
  if (o.type === 'promo') {
    const l = o.listingId && (await prisma.listing.findUnique({ where: { id: o.listingId } }));
    if (!l) throw bad('Tin của đơn này đã bị xóa — hãy từ chối và hoàn tiền.');
    const pkg = PROMO_PACKAGES.find((p) => p.id === o.packageId);
    const data = { bumpedAt: now };
    if (pkg.days) data.vipUntil = new Date(Math.max(now.getTime(), l.vipUntil?.getTime() || 0) + pkg.days * DAY);
    ops.push(prisma.listing.update({ where: { id: l.id }, data }));
  } else {
    if (!payerName) throw bad('Nhập tên chủ tài khoản hiển thị trên sao kê.');
    if (normName(payerName) !== normName(o.info.fullName))
      throw bad(`Tên chủ TK “${payerName}” không khớp họ tên khai báo “${o.info.fullName}”. Hãy từ chối và hoàn tiền.`);
    const u = await prisma.user.findUnique({ where: { id: o.userId } });
    if (!u) throw bad('Người dùng không tồn tại.');
    if (u.banned) throw bad('Người dùng đã bị khóa.');
    ops.push(
      prisma.user.update({
        where: { id: u.id },
        data: {
          verifiedUntil: new Date(Math.max(now.getTime(), u.verifiedUntil?.getTime() || 0) + VERIFY_PLAN.days * DAY),
          verifiedAt: u.verifiedAt ?? now,
          verifiedInfo: { fullName: o.info.fullName, phone: o.info.phone, bankName: o.info.bankName, bankAccount: o.info.bankAccount },
        },
      })
    );
  }
  ops.push(prisma.order.update({ where: { id }, data: { status: 'approved', handledAt: now, payerName: payerName || null } }));
  await prisma.$transaction(ops);
  res.json({ ok: true });
});

r.post('/admin/orders/:id/reject', async (req, res) => {
  const id = intParam(req.params.id);
  const reason = z.string().trim().max(200).default('').parse(req.body?.reason);
  const o = await prisma.order.findUnique({ where: { id } });
  if (!o || o.status !== 'pending') throw bad('Đơn không ở trạng thái chờ duyệt.');
  await prisma.order.update({ where: { id }, data: { status: 'rejected', reason, handledAt: new Date() } });
  res.json({ ok: true });
});

r.post('/admin/users/:username/unverify', async (req, res) => {
  await prisma.user.updateMany({ where: { username: req.params.username }, data: { verifiedUntil: null } });
  res.json({ ok: true });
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
 * Xác nhận lừa đảo: khóa tài khoản, thu hồi xác minh, ẩn mọi tin của người bán,
 * đưa username + SĐT/Zalo trên tin + họ tên/SĐT/số TK đã xác minh vào danh sách đen.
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
  const vi = s.verifiedInfo;
  if (vi?.phone) phones.add(normDigits(vi.phone));
  const entries = [
    { type: 'username', value: s.username.toLowerCase(), label: s.username },
    ...[...phones].map((p) => ({ type: 'phone', value: p, label: p })),
    ...(vi?.bankAccount ? [{ type: 'bank', value: normDigits(vi.bankAccount), label: `${vi.bankName} ${vi.bankAccount}` }] : []),
    ...(vi?.fullName ? [{ type: 'name', value: normName(vi.fullName), label: vi.fullName }] : []),
  ].map((e) => ({ ...e, note: reason }));

  await prisma.$transaction([
    prisma.user.update({ where: { id: s.id }, data: { banned: true, bannedAt: now, banReason: reason, verifiedUntil: null } }),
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

/** Gỡ 1 mục. Gỡ mục username thì mở khóa tài khoản (không tự cấp lại xác minh). */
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
