import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../db.js';
import { isAdmin, requireUser } from '../auth.js';
import { assertNotBlacklisted } from '../blacklist.js';
import { CLASSES, FRAUD_REASON, PRICE_RANGES, REPORT_REASONS, SERVERS } from '../config.js';
import { LISTING_INCLUDE, listing as ser } from '../serialize.js';
import { EVIDENCE_URL_RE, PUBLIC_URL_RE } from '../uploads.js';
import { HttpError, bad, intParam } from '../util.js';

const r = Router();

const ListingBody = z.object({
  title: z.string().trim().min(10, 'Tiêu đề tối thiểu 10 ký tự.').max(100),
  server: z.enum(SERVERS, { errorMap: () => ({ message: 'Vui lòng chọn server.' }) }),
  cls: z.enum(CLASSES, { errorMap: () => ({ message: 'Vui lòng chọn phái.' }) }),
  level: z.coerce.number().int().min(1, 'Level không hợp lệ.').max(999),
  price: z.coerce.number().int().min(10_000, 'Giá tối thiểu 10.000đ.').max(1_000_000_000),
  negotiable: z.boolean().default(false),
  gear: z.string().trim().max(100).default(''),
  pet: z.string().trim().max(100).default(''),
  desc: z.string().trim().max(3000).default(''),
  images: z.array(z.string().regex(PUBLIC_URL_RE, 'Ảnh không hợp lệ.')).max(6, 'Tối đa 6 ảnh.').default([]),
  contact: z.object({
    zalo: z.string().trim().max(20).default(''),
    phone: z.string().trim().max(20).default(''),
    facebook: z.union([z.literal(''), z.string().trim().url('Link Facebook không hợp lệ.').max(300)]).default(''),
  }),
});

async function parseListing(body) {
  const d = ListingBody.parse(body);
  const c = d.contact;
  if (!c.zalo && !c.phone && !c.facebook) throw bad('Cần ít nhất 1 cách liên hệ (Zalo, SĐT hoặc Facebook).');
  await assertNotBlacklisted({ phones: [c.zalo, c.phone] });
  const { contact, ...rest } = d;
  return { ...rest, contactZalo: c.zalo, contactPhone: c.phone, contactFacebook: c.facebook };
}

async function ownListing(req, id) {
  const l = await prisma.listing.findUnique({ where: { id }, include: LISTING_INCLUDE });
  if (!l) throw new HttpError(404, 'Tin không tồn tại.');
  if (l.sellerId !== req.user.id && !isAdmin(req.user)) throw new HttpError(403, 'Bạn không có quyền sửa tin này.');
  return l;
}

// ---------- Danh sách tin ----------
r.get('/listings', async (req, res) => {
  const q = req.query;
  const me = req.user;
  const seller = typeof q.seller === 'string' ? q.seller : '';
  // Chủ tin / admin vẫn thấy tin bị tạm ẩn của mình; người khác thì không.
  const showHidden = !!me && (isAdmin(me) || (seller && seller === me.username));
  const now = new Date();
  const and = [];
  if (!showHidden) and.push({ holdSince: null }, { seller: { banned: false } });
  const text = typeof q.q === 'string' ? q.q.trim() : '';
  if (text) {
    const or = [{ title: { contains: text, mode: 'insensitive' } }];
    if (/^\d+$/.test(text) && Number(text) < 2 ** 31) or.push({ id: Number(text) });
    and.push({ OR: or });
  }
  if (SERVERS.includes(q.server)) and.push({ server: q.server });
  if (CLASSES.includes(q.cls)) and.push({ cls: q.cls });
  if (seller) and.push({ seller: { username: seller } });
  if (PRICE_RANGES[q.range] && q.range !== 'all') and.push({ price: PRICE_RANGES[q.range] });
  if (q.includeSold === 'false') and.push({ status: { not: 'sold' } });
  if (q.verifiedOnly === 'true') and.push({ seller: { verifiedUntil: { gt: now }, banned: false } });
  if (q.vipOnly === 'true') and.push({ vipUntil: { gt: now }, status: { not: 'sold' } });

  const withReports = showHidden;
  const rows = await prisma.listing.findMany({
    where: { AND: and },
    include: { ...LISTING_INCLUDE, ...(withReports ? { reports: { select: { reason: true, fraud: true, createdAt: true } } } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 2000, // TODO: phân trang phía server khi số tin lớn
  });
  const items = rows.map((l) => ser(l, { reports: withReports ? 'own' : 'none' }));

  const fresh = (a) => a.bumpedAt || a.createdAt;
  const live = (a) => (a.vip && a.status !== 'sold' ? 1 : 0);
  const sorters = {
    new: (a, b) => live(b) - live(a) || fresh(b) - fresh(a), // VIP đang bán lên trước
    asc: (a, b) => a.price - b.price,
    desc: (a, b) => b.price - a.price,
    level: (a, b) => b.level - a.level,
    views: (a, b) => b.views - a.views,
  };
  items.sort(sorters[q.sort] || sorters.new);
  res.json(items);
});

// ---------- Chi tiết tin ----------
r.get('/listings/:id', async (req, res) => {
  const id = intParam(req.params.id);
  const l = await prisma.listing.findUnique({
    where: { id },
    include: { ...LISTING_INCLUDE, reports: { select: { reason: true, fraud: true, createdAt: true } } },
  });
  if (!l) throw new HttpError(404, 'Tin không tồn tại hoặc đã bị xóa.');
  const me = req.user;
  const privileged = !!me && (isAdmin(me) || me.id === l.sellerId);
  if ((l.holdSince || l.seller.banned) && !privileged) return res.json({ id: l.id, hidden: true, banned: l.seller.banned });
  if (req.query.view === '1' && !privileged) {
    await prisma.listing.update({ where: { id }, data: { views: { increment: 1 } } });
    l.views += 1;
  }
  res.json(ser(l, { reports: privileged ? 'own' : 'none' }));
});

r.post('/listings', requireUser, async (req, res) => {
  const data = await parseListing(req.body);
  const l = await prisma.listing.create({ data: { ...data, sellerId: req.user.id }, include: LISTING_INCLUDE });
  res.status(201).json(ser(l));
});

r.put('/listings/:id', requireUser, async (req, res) => {
  const id = intParam(req.params.id);
  await ownListing(req, id);
  const data = await parseListing(req.body);
  const l = await prisma.listing.update({ where: { id }, data, include: LISTING_INCLUDE });
  res.json(ser(l));
});

r.patch('/listings/:id/status', requireUser, async (req, res) => {
  const id = intParam(req.params.id);
  const { status } = z.object({ status: z.enum(['selling', 'sold']) }).parse(req.body);
  await ownListing(req, id);
  const l = await prisma.listing.update({ where: { id }, data: { status }, include: LISTING_INCLUDE });
  res.json(ser(l));
});

r.delete('/listings/:id', requireUser, async (req, res) => {
  const id = intParam(req.params.id);
  await ownListing(req, id);
  await prisma.listing.delete({ where: { id } });
  res.status(204).end();
});

// ---------- Báo cáo ----------
const reportLimit = rateLimit({ windowMs: 60 * 60_000, limit: 20, message: { error: 'Bạn gửi quá nhiều báo cáo, vui lòng thử lại sau.' } });

const ReportBody = z.object({
  reason: z.enum(REPORT_REASONS),
  note: z.string().trim().max(1000).default(''),
  evidence: z.array(z.string().regex(EVIDENCE_URL_RE, 'Ảnh bằng chứng không hợp lệ.')).max(4).default([]),
  amountLost: z.coerce.number().int().min(0).max(1_000_000_000).default(0),
});

/** Báo cáo lừa đảo: bắt buộc đăng nhập + mô tả + ảnh bằng chứng; tin bị TẠM ẨN ngay. */
r.post('/listings/:id/reports', reportLimit, async (req, res) => {
  const id = intParam(req.params.id);
  const d = ReportBody.parse(req.body);
  const me = req.user && !req.user.banned ? req.user : null;
  const fraud = d.reason === FRAUD_REASON;
  const l = await prisma.listing.findUnique({ where: { id } });
  if (!l) throw new HttpError(404, 'Tin không tồn tại.');
  if (fraud) {
    if (!me) throw new HttpError(401, 'Cần đăng nhập để báo cáo lừa đảo (để admin liên hệ lại bạn).');
    if (d.note.length < 20) throw bad('Hãy mô tả sự việc (tối thiểu 20 ký tự).');
    if (d.evidence.length === 0) throw bad('Cần ít nhất 1 ảnh bằng chứng (đoạn chat, biên lai chuyển khoản...).');
  }
  if (me && me.id === l.sellerId) throw bad('Bạn không thể báo cáo tin của chính mình.');
  if (me && (await prisma.report.findFirst({ where: { listingId: id, reporterId: me.id } })))
    throw bad('Bạn đã báo cáo tin này rồi.');
  await prisma.$transaction([
    prisma.report.create({
      data: {
        listingId: id, reporterId: me?.id ?? null, reason: d.reason, fraud, note: d.note,
        evidence: fraud ? d.evidence : [], amountLost: fraud ? d.amountLost : 0,
      },
    }),
    ...(fraud && !l.holdSince
      ? [prisma.listing.update({ where: { id }, data: { holdSince: new Date(), holdBy: me.username } })]
      : []),
  ]);
  res.status(201).json({ hidden: fraud });
});

export default r;
