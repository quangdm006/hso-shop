import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireUser } from '../auth.js';
import { assertNotBlacklisted } from '../blacklist.js';
import { config } from '../config.js';
import { sendSms } from '../sms.js';
import { HttpError, bad, normDigits } from '../util.js';

const r = Router();
const Phone = z.string().trim().regex(/^0\d{9}$/, 'Số điện thoại phải có 10 số, bắt đầu bằng 0.');

r.post('/otp/send', requireUser, async (req, res) => {
  const phone = normDigits(Phone.parse(req.body.phone));
  await assertNotBlacklisted({ phones: [phone] });
  const since = (msAgo) => new Date(Date.now() - msAgo);
  const last = await prisma.otp.findFirst({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' } });
  if (last && last.createdAt > since(60_000)) throw new HttpError(429, 'Vui lòng đợi 60 giây trước khi gửi lại mã.');
  const hourCount = await prisma.otp.count({ where: { userId: req.user.id, createdAt: { gt: since(3_600_000) } } });
  if (hourCount >= 5) throw new HttpError(429, 'Bạn đã yêu cầu quá nhiều mã, thử lại sau 1 giờ.');

  const code = String(100000 + Math.floor(Math.random() * 900000));
  await prisma.otp.create({
    data: { userId: req.user.id, phone, codeHash: await bcrypt.hash(code, 8), expiresAt: new Date(Date.now() + 5 * 60_000) },
  });
  if (config.otpDevMode) return res.json({ demoCode: code });
  await sendSms(phone, `Ma xac minh Cho Nick HSO: ${code}. Het han sau 5 phut.`);
  res.json({ sent: true });
});

r.post('/otp/check', requireUser, async (req, res) => {
  const phone = normDigits(Phone.parse(req.body.phone));
  const code = z.string().trim().length(6, 'Mã OTP gồm 6 số.').parse(req.body.code);
  const otp = await prisma.otp.findFirst({
    where: { userId: req.user.id, phone, verifiedAt: null }, orderBy: { createdAt: 'desc' },
  });
  if (!otp) throw bad('Hãy bấm “Gửi mã” trước.');
  if (otp.expiresAt < new Date()) throw bad('Mã đã hết hạn, hãy gửi lại.');
  if (otp.attempts >= 5) throw bad('Nhập sai quá nhiều lần, hãy gửi mã mới.');
  if (!(await bcrypt.compare(code, otp.codeHash))) {
    await prisma.otp.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    throw bad('Mã OTP không đúng.');
  }
  await prisma.otp.update({ where: { id: otp.id }, data: { verifiedAt: new Date() } });
  res.json({ ok: true });
});

export default r;
