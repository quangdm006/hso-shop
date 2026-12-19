// Tạo tài khoản admin từ biến môi trường, và (tùy chọn) dữ liệu mẫu cho bản demo.
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { prisma } from './db.js';
import { CLASSES, DAY, SERVERS, config } from './config.js';

export async function ensureAdmin() {
  const { username, password } = config.admin;
  if (!username || !password) return;
  const u = await prisma.user.findUnique({ where: { username } });
  if (!u) {
    await prisma.user.create({
      data: { username, email: `${username}@localhost`, role: 'admin', passwordHash: await bcrypt.hash(password, 10) },
    });
    console.log(`[seed] Đã tạo tài khoản admin "${username}"`);
  } else if (u.role !== 'admin') {
    await prisma.user.update({ where: { id: u.id }, data: { role: 'admin' } });
  }
}

export async function seedDemo() {
  if (!config.seedDemo || (await prisma.listing.count()) > 0) return;
  const now = Date.now();
  const sellers = [
    { username: 'tuankiem', zalo: '0901000001', phone: '0901000001', facebook: '', verified: true },
    { username: 'minhhso', zalo: '0902000002', phone: '', facebook: 'https://facebook.com/', verified: false },
    { username: 'longvuong', zalo: '0903000003', phone: '0903000003', facebook: '', verified: true },
    { username: 'baoanh99', zalo: '', phone: '0904000004', facebook: 'https://facebook.com/', verified: false },
  ];
  const ids = [];
  for (const s of sellers) {
    const u = await prisma.user.upsert({
      where: { username: s.username },
      update: {},
      create: {
        username: s.username, email: `${s.username}@demo.local`, passwordHash: await bcrypt.hash(crypto.randomUUID(), 4),
        zalo: s.zalo, phone: s.phone, facebook: s.facebook, createdAt: new Date(now - 60 * DAY),
        ...(s.verified ? { verifiedUntil: new Date(now + 300 * DAY), verifiedAt: new Date(now - 30 * DAY) } : {}),
      },
    });
    ids.push({ ...s, id: u.id });
  }
  const names = ['Long', 'Hổ', 'Phượng', 'Kiếm', 'Ảnh', 'Thần', 'Vương', 'Bá'];
  for (let i = 15; i >= 0; i--) {
    const cls = CLASSES[i % CLASSES.length];
    const level = 60 + ((i * 7) % 60);
    const s = ids[i % ids.length];
    const created = new Date(now - i * 3.7 * 3_600_000);
    await prisma.listing.create({
      data: {
        title: `${cls} ${names[i % names.length]} Lv${level} đồ +${8 + (i % 8)}`,
        server: SERVERS[i % SERVERS.length], cls, level,
        price: Math.round((level * 6000 + (i % 5) * 80_000) / 10_000) * 10_000,
        negotiable: i % 3 === 0, gear: `Đồ +${8 + (i % 8)}`, pet: i % 2 === 0 ? 'Có thú cưỡi' : 'Không',
        desc: 'Acc chính chủ, trắng thông tin, giao đủ tài khoản + mật khẩu + email. Liên hệ Zalo để xem acc trực tiếp.',
        contactZalo: s.zalo, contactPhone: s.phone, contactFacebook: s.facebook,
        status: i % 7 === 3 ? 'sold' : 'selling', views: 20 + ((i * 37) % 300), sellerId: s.id,
        createdAt: created,
        ...([1, 6, 8].includes(i) ? { vipUntil: new Date(now + 3 * DAY), bumpedAt: new Date(now - i * 600_000) } : {}),
      },
    });
  }
  console.log('[seed] Đã tạo dữ liệu mẫu');
}
