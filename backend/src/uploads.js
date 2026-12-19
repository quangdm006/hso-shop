// Upload ảnh: ảnh tin đăng (công khai) và ảnh bằng chứng lừa đảo (chỉ admin xem).
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { config } from './config.js';
import { bad } from './util.js';

export const PUBLIC_DIR = path.resolve(config.uploadDir, 'public');
export const PRIVATE_DIR = path.resolve(config.uploadDir, 'private');
await fs.mkdir(PUBLIC_DIR, { recursive: true });
await fs.mkdir(PRIVATE_DIR, { recursive: true });

export const PUBLIC_URL_RE = /^\/uploads\/[a-f0-9]{32}\.(jpg|png|webp)$/;
export const EVIDENCE_URL_RE = /^\/api\/admin\/evidence\/[a-f0-9]{32}\.(jpg|png|webp)$/;
export const FILE_NAME_RE = /^[a-f0-9]{32}\.(jpg|png|webp)$/;

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 6 },
});

/** Nhận diện loại ảnh bằng "magic bytes", không tin tên file / mime client gửi. */
function sniff(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}

export async function saveFiles(files, kind) {
  if (!files?.length) throw bad('Chưa chọn ảnh.');
  const dir = kind === 'evidence' ? PRIVATE_DIR : PUBLIC_DIR;
  const urls = [];
  for (const f of files) {
    const ext = sniff(f.buffer);
    if (!ext) throw bad('Chỉ nhận ảnh JPG, PNG hoặc WEBP.');
    const name = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
    await fs.writeFile(path.join(dir, name), f.buffer);
    urls.push(kind === 'evidence' ? `/api/admin/evidence/${name}` : `/uploads/${name}`);
  }
  return urls;
}
