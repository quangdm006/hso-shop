// Cấu hình + hằng số nghiệp vụ. GIÁ GÓI ĐƯỢC QUYẾT ĐỊNH Ở ĐÂY (server), không tin giá từ client.

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Thiếu biến môi trường ${name}`);
  return v;
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  jwtSecret: required('JWT_SECRET'),
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  // true = không gửi SMS thật, trả mã OTP về cho client (CHỈ dùng khi demo/dev)
  otpDevMode: process.env.OTP_DEV_MODE === 'true',
  seedDemo: process.env.SEED_DEMO === 'true',
  admin: { username: process.env.ADMIN_USERNAME || '', password: process.env.ADMIN_PASSWORD || '' },
  bank: {
    bank: process.env.BANK_NAME || 'MB Bank',
    number: process.env.BANK_NUMBER || '0000 1234 5678',
    owner: process.env.BANK_OWNER || 'NGUYEN VAN A',
  },
  trustProxy: process.env.TRUST_PROXY || '1',
};

export const SERVERS = ['sv1', 'sv2', 'sv3', 'sv4'];
export const CLASSES = ['Chiến Binh', 'Sát Thủ', 'Pháp Sư', 'Xạ Thủ'];

export const PRICE_RANGES = {
  all: {},
  lt300: { lt: 300_000 },
  '300-1m': { gte: 300_000, lte: 1_000_000 },
  gt1m: { gt: 1_000_000 },
};

export const PROMO_PACKAGES = [
  { id: 'bump', name: 'Đẩy tin', price: 10_000, days: 0 },
  { id: 'vip3', name: 'VIP 3 ngày', price: 25_000, days: 3 },
  { id: 'vip7', name: 'VIP 7 ngày', price: 50_000, days: 7 },
];

export const VERIFY_PLAN = { price: 50_000, days: 365 };

export const FRAUD_REASON = 'Lừa đảo — tôi đã bị mất tiền / acc';
export const REPORT_REASONS = [
  FRAUD_REASON,
  'Nghi ngờ lừa đảo (chưa mất tiền)',
  'Thông tin sai sự thật',
  'Acc đã bán nhưng chưa gỡ tin',
  'Spam / đăng trùng lặp',
  'Nội dung không phù hợp',
];

export const DAY = 86_400_000;
