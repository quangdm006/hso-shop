import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { isVerified, requireUser } from '../auth.js';
import { assertNotBlacklisted } from '../blacklist.js';
import { PROMO_PACKAGES, VERIFY_PLAN } from '../config.js';
import { order as ser } from '../serialize.js';
import { HttpError, bad, normDigits, normName } from '../util.js';

const r = Router();

const OrderBody = z.object({
  type: z.enum(['promo', 'verify']),
  code: z.string().regex(/^HSO[A-Z0-9]{6}$/, 'Mã đơn không hợp lệ.'),
  packageId: z.string().optional(),
  listingId: z.coerce.number().int().positive().optional(),
  info: z
    .object({
      fullName: z.string().trim().max(100),
      phone: z.string().trim(),
      bankName: z.string().trim().max(50),
      bankAccount: z.string().trim().max(30),
      facebook: z.string().trim().max(300).optional().default(''),
      note: z.string().trim().max(500).optional().default(''),
      agree: z.boolean().optional(),
    })
    .optional(),
});

/** Tạo đơn khi người dùng báo đã chuyển khoản. Giá lấy từ cấu hình server. Admin duyệt mới kích hoạt. */
r.post('/orders', requireUser, async (req, res) => {
  const d = OrderBody.parse(req.body);
  const u = req.user;
  let data;
  let otpId = null;
  if (d.type === 'promo') {
    const pkg = PROMO_PACKAGES.find((p) => p.id === d.packageId);
    if (!pkg) throw bad('Gói không hợp lệ.');
    const l = await prisma.listing.findUnique({ where: { id: d.listingId ?? 0 } });
    if (!l || l.sellerId !== u.id) throw new HttpError(403, 'Bạn chỉ mua gói cho tin của mình.');
    if (l.status === 'sold') throw bad('Tin đã bán, không thể mua gói.');
    if (l.holdSince) throw bad('Tin đang tạm ẩn để kiểm tra, chưa thể mua gói.');
    if (await prisma.order.findFirst({ where: { status: 'pending', type: 'promo', listingId: l.id } }))
      throw bad('Tin này đang có đơn chờ duyệt.');
    data = { type: 'promo', packageId: pkg.id, listingId: l.id, amount: pkg.price, title: `${pkg.name} — tin #${l.id}` };
  } else {
    const i = d.info;
    if (!i) throw bad('Thiếu thông tin xác minh.');
    if (await prisma.order.findFirst({ where: { status: 'pending', type: 'verify', userId: u.id } }))
      throw bad('Bạn đang có yêu cầu xác minh chờ duyệt.');
    if (normName(i.fullName).split(' ').length < 2) throw bad('Nhập đầy đủ họ và tên theo CCCD.');
    const bankAccount = normDigits(i.bankAccount);
    if (!i.bankName || bankAccount.length < 6) throw bad('Nhập ngân hàng và số tài khoản bạn sẽ dùng để chuyển phí.');
    if (!i.agree) throw bad('Bạn cần đồng ý với điều kiện xác minh.');
    const phone = normDigits(i.phone);
    // SĐT phải vừa xác thực OTP (trong 30 phút) và chưa dùng cho đơn nào
    const otp = await prisma.otp.findFirst({
      where: { userId: u.id, phone, verifiedAt: { gt: new Date(Date.now() - 30 * 60_000) }, usedAt: null },
      orderBy: { verifiedAt: 'desc' },
    });
    if (!otp) throw bad('Số điện thoại chưa được xác thực OTP.');
    await assertNotBlacklisted({ phones: [phone], bankAccounts: [bankAccount], names: [i.fullName] });
    otpId = otp.id;
    data = {
      type: 'verify',
      amount: VERIFY_PLAN.price,
      title: isVerified(u) ? 'Gia hạn xác minh danh tính' : 'Xác minh danh tính',
      info: { fullName: i.fullName, phone, bankName: i.bankName, bankAccount, facebook: i.facebook, note: i.note },
    };
  }
  try {
    // Tạo đơn và đánh dấu OTP đã dùng trong cùng 1 transaction
    const [o] = await prisma.$transaction([
      prisma.order.create({ data: { ...data, code: d.code, userId: u.id }, include: { user: true } }),
      ...(otpId ? [prisma.otp.update({ where: { id: otpId }, data: { usedAt: new Date() } })] : []),
    ]);
    res.status(201).json(ser(o));
  } catch (e) {
    if (e.code === 'P2002') throw new HttpError(409, 'Mã đơn bị trùng, hãy tải lại trang để lấy mã mới.');
    throw e;
  }
});

r.get('/orders/mine', requireUser, async (req, res) => {
  const rows = await prisma.order.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, include: { user: true } });
  res.json(rows.map(ser));
});

export default r;
