import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import multer from 'multer';
import { ZodError } from 'zod';
import { config, PROMO_PACKAGES, VERIFY_PLAN } from './config.js';
import { prisma } from './db.js';
import { loadUser, requireUser } from './auth.js';
import { PUBLIC_DIR, saveFiles, upload } from './uploads.js';
import { ensureAdmin, seedDemo } from './seed.js';
import { HttpError } from './util.js';
import authRoutes from './routes/auth.js';
import listingRoutes from './routes/listings.js';
import otpRoutes from './routes/otp.js';
import orderRoutes from './routes/orders.js';
import adminRoutes from './routes/admin.js';

const app = express();
app.set('trust proxy', Number(config.trustProxy) || config.trustProxy); // chạy sau nginx: lấy đúng IP cho rate limit
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-origin' } }));
app.use(express.json({ limit: '200kb' }));
app.use(cookieParser());
app.use(loadUser);

// Ảnh tin đăng công khai (tên file ngẫu nhiên, không đổi -> cache lâu)
app.use('/uploads', express.static(PUBLIC_DIR, { maxAge: '30d', immutable: true, index: false }));

const api = express.Router();
api.get('/health', async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ ok: true });
});
api.get('/meta', (_req, res) => res.json({ bank: config.bank, packages: PROMO_PACKAGES, verifyPlan: VERIFY_PLAN }));
api.post('/uploads', requireUser, upload.array('files', 6), async (req, res) => {
  const kind = req.query.kind === 'evidence' ? 'evidence' : 'listing';
  res.status(201).json({ urls: await saveFiles(req.files, kind) });
});
api.use(authRoutes, listingRoutes, otpRoutes, orderRoutes, adminRoutes);
api.use((_req, _res, next) => next(new HttpError(404, 'Không tìm thấy API.')));
app.use('/api', api);

// Lỗi -> JSON { error } bằng tiếng Việt
app.use((err, _req, res, _next) => {
  if (err instanceof ZodError) return res.status(400).json({ error: err.issues[0]?.message || 'Dữ liệu không hợp lệ.' });
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Ảnh quá lớn (tối đa 3MB).' : err.code === 'LIMIT_FILE_COUNT' ? 'Quá nhiều ảnh.' : 'Upload lỗi.';
    return res.status(400).json({ error: msg });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Dữ liệu gửi lên quá lớn.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Dữ liệu không hợp lệ.' });
  console.error(err);
  res.status(500).json({ error: 'Lỗi máy chủ, vui lòng thử lại sau.' });
});

await ensureAdmin();
await seedDemo();
const server = app.listen(config.port, () => console.log(`API chạy ở cổng ${config.port}`));

const shutdown = () => server.close(() => prisma.$disconnect().then(() => process.exit(0)));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
