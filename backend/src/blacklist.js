import { prisma } from './db.js';
import { HttpError, normDigits } from './util.js';

export const BLOCKED_MSG = 'Thông tin này nằm trong danh sách đen do liên quan đến lừa đảo. Liên hệ quản trị nếu có nhầm lẫn.';

/** Tìm mục danh sách đen trùng với SĐT/Zalo hoặc username. */
export async function findBlacklisted({ phones = [], usernames = [] }) {
  const or = [
    ...phones.map(normDigits).filter(Boolean).map((value) => ({ type: 'phone', value })),
    ...usernames.filter(Boolean).map((u) => ({ type: 'username', value: u.toLowerCase() })),
  ];
  if (or.length === 0) return null;
  return prisma.blacklist.findFirst({ where: { OR: or } });
}

export async function assertNotBlacklisted(q) {
  if (await findBlacklisted(q)) throw new HttpError(403, BLOCKED_MSG);
}
